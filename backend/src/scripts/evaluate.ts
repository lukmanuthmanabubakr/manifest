import "./withKey.js";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { FIELD_KINDS } from "../ai/normalize.js";

const SAMPLES = path.resolve("..", "samples");
const REPORT = path.resolve("..", "docs", "EVALUATION.md");
const API = `http://localhost:${env.PORT}`;
const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".txt": "text/plain",
};
const TYPES: Record<string, string> = {
  invoice: "COMMERCIAL_INVOICE",
  "packing-list": "PACKING_LIST",
  "bill-of-lading": "BILL_OF_LADING",
};
const WEIGHT_TOLERANCE_KG = 1; // covers lb to kg rounding
const CONFIDENT = 0.7;

type Expected = {
  fields: Record<string, string | null>;
  lines: Record<string, string | null>[];
};
type Miss = {
  doc: string;
  field: string;
  expected: string | null;
  got: string | null;
  raw: string;
  confidence: number | null;
};

const docKey = (file: string) =>
  Object.keys(TYPES).find((k) => file.startsWith(k));

function matches(name: string, expected: string | null, got: string | null) {
  if (expected === null || got === null) return expected === got;
  if (FIELD_KINDS[name.split(".").pop()!] === "weight") {
    return Math.abs(Number(expected) - Number(got)) <= WEIGHT_TOLERANCE_KG;
  }
  return expected.trim() === got.trim();
}

async function upload(file: string, bytes: Buffer, mimeType: string) {
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(bytes)], { type: mimeType }),
    file,
  );
  const res = await fetch(`${API}/documents`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Upload of ${file} failed with ${res.status}`);
  return (await res.json()) as { id: string };
}

async function waitDone(id: string) {
  for (let i = 0; i < 180; i++) {
    const d = await prisma.document.findUniqueOrThrow({
      where: { id },
      select: { status: true, type: true },
    });
    if (["EXTRACTED", "NEEDS_REVIEW", "FAILED"].includes(d.status)) return d;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${id}`);
}

// Start clean. Cached AI answers are kept, so reruns cost nothing.
await prisma.document.deleteMany();

const misses: Miss[] = [];
const notes: string[] = [];
const perDoc: { doc: string; total: number; wrong: number }[] = [];

for (const shipment of (await readdir(SAMPLES))
  .filter((d) => d.startsWith("shipment-"))
  .sort()) {
  const dir = path.join(SAMPLES, shipment);
  const all = JSON.parse(
    await readFile(path.join(dir, "expected.json"), "utf8"),
  ) as Record<string, Expected>;

  for (const file of (await readdir(dir)).sort()) {
    const key = docKey(file);
    const mimeType = MIME[path.extname(file)];
    if (!key || !mimeType) continue;

    const doc = `${shipment}/${file}`;
    console.log("Running", doc);
    const { id } = await upload(
      file,
      await readFile(path.join(dir, file)),
      mimeType,
    );
    const done = await waitDone(id);

    if (done.type !== TYPES[key])
      notes.push(`${doc}: classified as ${done.type}, expected ${TYPES[key]}`);
    if (done.status !== "EXTRACTED") {
      notes.push(`${doc}: ended as ${done.status}, so no fields were compared`);
      continue;
    }

    const rows = await prisma.extractedField.findMany({
      where: { documentId: id },
    });
    const byName = new Map(rows.map((r) => [r.name, r]));
    // The email does not print the container number, so none is expected.
    const base = all[key]!;
    const expected: Expected = file.startsWith("packing-list-email")
      ? { ...base, fields: { ...base.fields, containerNumber: null } }
      : base;
    const wanted: [string, string | null][] = [
      ...Object.entries(expected.fields),
      ...expected.lines.flatMap((line, i) =>
        Object.entries(line).map(
          ([n, v]) => [`lines.${i}.${n}`, v] as [string, string | null],
        ),
      ),
    ];

    let wrong = 0;
    for (const [name, want] of wanted) {
      const row = byName.get(name);
      const got = row?.value ?? null;
      if (!matches(name, want, got)) {
        wrong++;
        misses.push({
          doc,
          field: name,
          expected: want,
          got,
          raw: row?.rawValue ?? "",
          confidence: row?.confidence ?? null,
        });
      }
    }
    const lineCount =
      Math.max(
        -1,
        ...rows.map((r) =>
          /^lines\.(\d+)\./.test(r.name) ? Number(r.name.split(".")[1]) : -1,
        ),
      ) + 1;
    if (lineCount !== expected.lines.length)
      notes.push(
        `${doc}: found ${lineCount} line items, expected ${expected.lines.length}`,
      );
    perDoc.push({ doc, total: wanted.length, wrong });
  }
}

const total = perDoc.reduce((n, d) => n + d.total, 0);
const wrongTotal = perDoc.reduce((n, d) => n + d.wrong, 0);
const confidentWrong = misses.filter(
  (m) => (m.confidence ?? 0) >= CONFIDENT,
).length;
const cell = (v: string | null) =>
  v === null ? "(none)" : v.replace(/\|/g, "/").replace(/\n/g, " ");

const report = [
  "# Extraction accuracy against the answer key",
  "",
  `Model: ${env.GEMINI_MODEL}. Run on ${new Date().toISOString().slice(0, 10)}.`,
  "",
  `**${total - wrongTotal} of ${total} fields correct (${((100 * (total - wrongTotal)) / total).toFixed(1)}%).**`,
  `Wrong fields: ${wrongTotal}. Of those, ${confidentWrong} had confidence of ${CONFIDENT} or more (the dangerous kind), and ${wrongTotal - confidentWrong} had lower confidence and would be flagged for a human.`,
  "",
  "| Document | Fields | Wrong |",
  "| --- | --- | --- |",
  ...perDoc.map((d) => `| ${d.doc} | ${d.total} | ${d.wrong} |`),
  "",
  "## Every wrong field",
  "",
  "| Document | Field | Expected | Got | Printed text | Confidence |",
  "| --- | --- | --- | --- | --- | --- |",
  ...misses.map(
    (m) =>
      `| ${m.doc} | ${m.field} | ${cell(m.expected)} | ${cell(m.got)} | ${cell(m.raw)} | ${m.confidence ?? "(none)"} |`,
  ),
  "",
  "## Other notes",
  "",
  ...(notes.length ? notes.map((n) => `- ${n}`) : ["- None"]),
  "",
].join("\n");

await writeFile(REPORT, report);
console.log("\n" + report);
await prisma.$disconnect();

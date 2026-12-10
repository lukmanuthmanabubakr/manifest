import "./withKey.js";
import { readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { prisma } from "../lib/prisma.js";

const API = "http://localhost:5902";
const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];

// The answer key's names for the five errors, mapped to ours.
const TYPE_MAP: Record<string, string> = {
  weight_mismatch: "WEIGHT_MISMATCH",
  consignee_spelling: "CONSIGNEE_SPELLING",
  quantity_mismatch: "QUANTITY_MISMATCH",
  invalid_container_number: "INVALID_CONTAINER",
  invoice_total_mismatch: "TOTAL_MISMATCH",
};

interface KeyError {
  type: string;
  expected: number | string;
  found: number | string;
}

function same(key: number | string, ours: string | null) {
  if (ours === null) return false;
  if (typeof key === "number") return Math.abs(Number(ours) - key) < 0.005;
  if (key.startsWith("check digit "))
    return ours.endsWith(key.slice("check digit ".length));
  return ours === key;
}

// The validate job writes a RULES_RUN audit row when it has finished.
async function waitForRules(shipmentId: string) {
  for (let i = 0; i < 40; i++) {
    const row = await prisma.auditLog.findFirst({
      where: { entity: "Shipment", entityId: shipmentId, action: "RULES_RUN" },
      select: { id: true },
    });
    if (row) return true;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

interface Finding {
  type: string;
  severity: string;
  expected: string | null;
  found: string | null;
  explanation: string | null;
}

interface Result {
  letter: string;
  finished: boolean;
  expectedCount: number;
  findings: Finding[];
  missing: KeyError[];
  extra: Finding[];
}

const results: Result[] = [];

for (const letter of ["a", "b", "c"]) {
  const dir = `../samples/shipment-${letter}`;
  const key = JSON.parse(readFileSync(`${dir}/answer-key.json`, "utf8")) as {
    errors?: KeyError[];
  };
  const errors = key.errors ?? [];

  console.log(`Running shipment ${letter.toUpperCase()}`);
  const shipment = await prisma.shipment.create({ data: {} });
  for (const name of FILES) {
    const form = new FormData();
    form.append("shipmentId", shipment.id);
    form.append(
      "file",
      new Blob([readFileSync(`${dir}/${name}`)], { type: "application/pdf" }),
      name,
    );
    const res = await fetch(`${API}/documents`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`Upload failed for ${name}: ${res.status}`);
  }

  const finished = await waitForRules(shipment.id);
  await new Promise((resolve) => setTimeout(resolve, 6000)); // the AI wording lands after the findings

  const findings = await prisma.discrepancy.findMany({
    where: { shipmentId: shipment.id },
    orderBy: { severity: "desc" },
    select: {
      type: true,
      severity: true,
      expected: true,
      found: true,
      explanation: true,
    },
  });

  // Match every answer key error to one finding. Whatever is left over is unexpected.
  const unmatched = [...findings];
  const missing: KeyError[] = [];
  for (const err of errors) {
    const i = unmatched.findIndex(
      (d) =>
        d.type === TYPE_MAP[err.type] &&
        same(err.expected, d.expected) &&
        same(err.found, d.found),
    );
    if (i === -1) missing.push(err);
    else unmatched.splice(i, 1);
  }

  results.push({
    letter: letter.toUpperCase(),
    finished,
    expectedCount: errors.length,
    findings,
    missing,
    extra: unmatched,
  });
  await prisma.shipment.delete({ where: { id: shipment.id } });
}

const passed = (r: Result) =>
  r.finished && r.missing.length === 0 && r.extra.length === 0;
const caught = results.reduce(
  (n, r) => n + (r.expectedCount - r.missing.length),
  0,
);
const expectedTotal = results.reduce((n, r) => n + r.expectedCount, 0);
const extraTotal = results.reduce((n, r) => n + r.extra.length, 0);

const lines = [
  "# Rules engine results against the answer key",
  "",
  `Run on ${new Date().toISOString().slice(0, 10)}. Each shipment is uploaded through the API, validated by the background job, and compared with its answer key.`,
  "",
  `**${caught} of ${expectedTotal} planted errors caught. ${extraTotal} false alarms.**`,
  "",
  "| Shipment | Errors in key | Findings | Missed | False alarms | Result |",
  "| --- | --- | --- | --- | --- | --- |",
  ...results.map(
    (r) =>
      `| ${r.letter} | ${r.expectedCount} | ${r.findings.length} | ${r.missing.length} | ${r.extra.length} | ${passed(r) ? "pass" : "FAIL"} |`,
  ),
  "",
  ...results.flatMap((r) => [
    `## Shipment ${r.letter}`,
    "",
    ...(r.findings.length
      ? r.findings.map((f) => `- **${f.severity}** ${f.type}: ${f.explanation}`)
      : ["No discrepancies."]),
    "",
  ]),
];
await writeFile("../docs/RULES-EVALUATION.md", lines.join("\n"));

for (const r of results)
  console.log(
    `Shipment ${r.letter}: ${passed(r) ? "pass" : "FAIL"} (${r.findings.length} findings, ${r.missing.length} missed, ${r.extra.length} extra)`,
  );
console.log(
  `${caught} of ${expectedTotal} caught, ${extraTotal} false alarms. Report written to docs/RULES-EVALUATION.md`,
);
await prisma.$disconnect();
process.exitCode = results.every(passed) ? 0 : 1;

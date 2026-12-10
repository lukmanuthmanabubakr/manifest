import "./withKey.js";
import { readFileSync } from "node:fs";
import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

const API = process.env.API_URL ?? "http://localhost:5902";
const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];
const reset = process.argv.includes("--reset");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The rules run writes an audit row when it has finished.
async function waitForRules(shipmentId: string) {
  for (let i = 0; i < 60; i++) {
    const row = await prisma.auditLog.findFirst({
      where: { entity: "Shipment", entityId: shipmentId, action: "RULES_RUN" },
      select: { id: true },
    });
    if (row) return true;
    await sleep(2000);
  }
  return false;
}

// 1. Load the saved AI answers, so the samples need no AI calls.
const saved = JSON.parse(readFileSync("../samples/ai-cache.json", "utf8")) as {
  fileHash: string;
  cacheKey: string;
  result: Prisma.InputJsonValue;
}[];
for (const row of saved) {
  await prisma.aiCache.upsert({
    where: { fileHash_cacheKey: { fileHash: row.fileHash, cacheKey: row.cacheKey } },
    create: row,
    update: { result: row.result },
  });
}
console.log(`Loaded ${saved.length} saved AI answers`);
const cacheLoaded = await prisma.aiCache.count();

if (reset) {
  const removed = await prisma.shipment.deleteMany({
    where: { reference: { startsWith: "DEMO-" } },
  });
  console.log(`Removed ${removed.count} old demo shipments`);
}

// 2. Upload each sample shipment through the real pipeline.
const summary = [];
for (const letter of ["a", "b", "c"]) {
  const reference = `DEMO-${letter.toUpperCase()}`;
  if (await prisma.shipment.findFirst({ where: { reference } })) {
    console.log(`${reference} already exists, skipping (use --reset to rebuild)`);
    continue;
  }
  const shipment = await prisma.shipment.create({ data: { reference } });
  for (const name of FILES) {
    const form = new FormData();
    form.append("shipmentId", shipment.id);
    form.append(
      "file",
      new Blob([readFileSync(`../samples/shipment-${letter}/${name}`)], {
        type: "application/pdf",
      }),
      name,
    );
    const res = await fetch(`${API}/documents`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`Upload failed for ${reference}/${name}: ${res.status}`);
  }

  const finished = await waitForRules(shipment.id);
  await sleep(3000); // the plain-English wording lands just after the findings
  const findings = await prisma.discrepancy.findMany({
    where: { shipmentId: shipment.id },
    select: { severity: true },
  });
  const current = await prisma.shipment.findUniqueOrThrow({
    where: { id: shipment.id },
    select: { status: true },
  });
  summary.push({
    reference,
    id: shipment.id,
    status: current.status,
    finished,
    findings: findings.length,
    critical: findings.filter((f) => f.severity === "HIGH").length,
  });
}
console.table(summary);

// 3. Proof: if every answer was saved, the AI was never called.
const cacheAfter = await prisma.aiCache.count();
console.log(`AI answers stored: ${cacheLoaded} after loading, ${cacheAfter} after seeding`);
console.log(
  cacheAfter === cacheLoaded
    ? "No new AI calls were needed."
    : "Some answers were missing, so the AI was called for them.",
);
await prisma.$disconnect();
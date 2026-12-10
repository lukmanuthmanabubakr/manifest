import "./withKey.js";
import { readFileSync } from "node:fs";
import { prisma } from "../lib/prisma.js";

const API = "http://localhost:5902";
const DIR = "../samples/shipment-a";
const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];
const approvedShipmentId = process.argv[2];
if (!approvedShipmentId) throw new Error("Pass the approved shipment id");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(label: string, check: () => Promise<boolean>) {
  for (let i = 0; i < 40; i++) {
    if (await check()) return;
    await sleep(2000);
  }
  throw new Error(`Timed out waiting for: ${label}`);
}

async function retry(label: string, documentId: string) {
  const res = await fetch(`${API}/documents/${documentId}/retry`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Reviewer": "Amaka" },
    body: JSON.stringify({ reason: "The total looked wrong, reading it again" }),
  });
  console.log(`\n${label}: ${res.status}`, JSON.stringify(await res.json()));
}

const runs = (shipmentId: string) =>
  prisma.auditLog.count({
    where: { entity: "Shipment", entityId: shipmentId, action: "RULES_RUN" },
  });

const shipment = await prisma.shipment.create({ data: {} });
for (const name of FILES) {
  const form = new FormData();
  form.append("shipmentId", shipment.id);
  form.append(
    "file",
    new Blob([readFileSync(`${DIR}/${name}`)], { type: "application/pdf" }),
    name,
  );
  const res = await fetch(`${API}/documents`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Upload failed for ${name}: ${res.status}`);
}
await waitUntil("first rules run", async () => (await runs(shipment.id)) >= 1);

const invoice = await prisma.document.findFirstOrThrow({
  where: { shipmentId: shipment.id, type: "COMMERCIAL_INVOICE" },
});
const before = await prisma.extractedField.count({ where: { documentId: invoice.id } });
console.log(`\nInvoice has ${before} fields before the retry`);

await retry("1. Retry the invoice", invoice.id);
await retry("2. Retry again straight away", invoice.id);

await waitUntil("re-extraction", async () => {
  const d = await prisma.document.findUniqueOrThrow({ where: { id: invoice.id } });
  return d.status === "EXTRACTED";
});
await waitUntil("second rules run", async () => (await runs(shipment.id)) >= 2);

const history = await prisma.extractionHistory.findMany({
  where: { documentId: invoice.id },
});
console.log("\nHistory kept:");
console.table(
  history.map((h) => ({
    attempt: h.attempt,
    status: h.status,
    reviewer: h.reviewer,
    reason: h.reason,
    fieldsSaved: Array.isArray(h.fields) ? h.fields.length : 0,
  })),
);
const after = await prisma.extractedField.count({ where: { documentId: invoice.id } });
console.log(`Invoice has ${after} fields after the retry`);

const locked = await prisma.document.findFirstOrThrow({
  where: { shipmentId: approvedShipmentId },
});
await retry("3. Retry on an approved shipment", locked.id);

await prisma.$disconnect();
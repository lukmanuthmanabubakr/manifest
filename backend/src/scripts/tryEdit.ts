import "./withKey.js";
import { readFileSync } from "node:fs";
import { prisma } from "../lib/prisma.js";

const API = "http://localhost:5902";
const DIR = "../samples/shipment-b";
const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];

// Waits until the shipment has had at least `runs` rules runs.
async function waitForRuns(shipmentId: string, runs: number) {
  for (let i = 0; i < 40; i++) {
    const count = await prisma.auditLog.count({
      where: { entity: "Shipment", entityId: shipmentId, action: "RULES_RUN" },
    });
    if (count >= runs) return;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("Rules did not finish in time");
}

async function show(shipmentId: string, label: string) {
  const rows = await prisma.discrepancy.findMany({
    where: { shipmentId },
    select: { type: true, status: true, expected: true, found: true },
  });
  console.log(`\n${label}: ${rows.length} findings`);
  console.table(rows);
}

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

await waitForRuns(shipment.id, 1);
await show(shipment.id, "Before the edit");

// Fix the wrong bill of lading weight, as a reviewer would.
const field = await prisma.extractedField.findFirstOrThrow({
  where: {
    name: "grossWeight",
    document: { shipmentId: shipment.id, type: "BILL_OF_LADING" },
  },
});
console.log(`\nEditing grossWeight ${field.value} -> 9230.5`);

const res = await fetch(`${API}/fields/${field.id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json", "X-Reviewer": "Amaka" },
  body: JSON.stringify({
    value: "9230.5",
    reason: "Checked the scanned bill of lading, weight was misread",
  }),
});
console.log("PATCH status:", res.status, await res.json());

await waitForRuns(shipment.id, 2);
await show(shipment.id, "After the edit");

const actions = await prisma.reviewAction.findMany({
  where: { shipmentId: shipment.id },
  select: { action: true, reviewer: true, note: true, previousValue: true, newValue: true },
});
console.log("\nReview actions:");
console.table(actions);
console.log("Shipment id (kept for later tests):", shipment.id);
await prisma.$disconnect();
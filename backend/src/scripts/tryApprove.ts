import "./withKey.js";
import { prisma } from "../lib/prisma.js";

const API = "http://localhost:5902";
const shipmentId = process.argv[2];
if (!shipmentId) throw new Error("Pass the shipment id");

async function call(label: string, path: string, method: string, body: object) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Reviewer": "Amaka" },
    body: JSON.stringify(body),
  });
  console.log(`\n${label}: ${res.status}`);
  console.log(JSON.stringify(await res.json()));
}

await call("1. Approve with critical findings open", `/shipments/${shipmentId}/approve`, "POST", {});

await call("2. Approve with an override reason", `/shipments/${shipmentId}/approve`, "POST", {
  overrideReason: "Customer confirmed the figures by phone, paperwork follows",
});

await call("3. Approve again", `/shipments/${shipmentId}/approve`, "POST", {});

const field = await prisma.extractedField.findFirstOrThrow({
  where: { document: { shipmentId } },
});
await call("4. Edit a field after approval", `/fields/${field.id}`, "PATCH", {
  value: "changed",
  reason: "Trying to change an approved shipment",
});

const shipment = await prisma.shipment.findUniqueOrThrow({
  where: { id: shipmentId },
  select: { status: true },
});
console.log("\nShipment status:", shipment.status);

const actions = await prisma.reviewAction.findMany({
  where: { shipmentId, action: "APPROVE_SHIPMENT" },
  select: { reviewer: true, note: true, previousValue: true, newValue: true },
});
console.table(actions);
await prisma.$disconnect();
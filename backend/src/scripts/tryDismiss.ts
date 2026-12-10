import "./withKey.js";
import { prisma } from "../lib/prisma.js";
import { checkShipment } from "../services/discrepancies.js";

const API = "http://localhost:5902";
const shipmentId = process.argv[2];
if (!shipmentId) throw new Error("Pass the shipment id");

async function show(label: string) {
  const rows = await prisma.discrepancy.findMany({
    where: { shipmentId },
    select: { type: true, status: true },
  });
  console.log(`\n${label}:`);
  console.table(rows);
}

const target = await prisma.discrepancy.findFirstOrThrow({
  where: { shipmentId, type: "CONSIGNEE_SPELLING", status: "OPEN" },
});

async function dismiss() {
  const res = await fetch(`${API}/discrepancies/${target.id}/dismiss`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Reviewer": "Amaka" },
    body: JSON.stringify({ reason: "Both spellings are on file for this customer" }),
  });
  console.log("Dismiss status:", res.status, await res.json());
}

await show("Before");
await dismiss();
await dismiss(); // should be refused with 409
await checkShipment(shipmentId); // rules run again
await show("After dismiss and a rules re-run");

const actions = await prisma.reviewAction.findMany({
  where: { shipmentId, action: "REJECT" },
  select: { reviewer: true, note: true, previousValue: true, newValue: true },
});
console.log("\nReview actions:");
console.table(actions);
await prisma.$disconnect();
import { readFileSync } from "node:fs";
import { prisma } from "../lib/prisma.js";

const shipment = await prisma.shipment.create({ data: {} });

for (const name of ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"]) {
  const form = new FormData();
  form.append("shipmentId", shipment.id);
  form.append(
    "file",
    new Blob([readFileSync(`../samples/shipment-b/${name}`)], {
      type: "application/pdf",
    }),
    name,
  );
  const res = await fetch("http://localhost:5902/documents", {
    method: "POST",
    body: form,
  });
  console.log("uploaded", name, res.status);
}

// Nothing else is called: extraction finishes, then validation should start by itself.
for (let i = 0; i < 15; i++) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const s = await prisma.shipment.findUniqueOrThrow({
    where: { id: shipment.id },
    select: { status: true, _count: { select: { discrepancies: true } } },
  });
  console.log(
    `after ${(i + 1) * 2}s: status ${s.status}, ${s._count.discrepancies} discrepancies`,
  );
  if (s._count.discrepancies > 0) break;
}

// The AI wording is added a few seconds after the findings are saved.
await new Promise((resolve) => setTimeout(resolve, 8000));
const rows = await prisma.discrepancy.findMany({
  where: { shipmentId: shipment.id },
  select: { type: true, explanation: true },
});
for (const r of rows) console.log(`\n${r.type}\n${r.explanation}`);

await prisma.shipment.delete({ where: { id: shipment.id } }); // removes its documents and findings too
await prisma.$disconnect();

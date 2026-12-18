import { prisma } from "../lib/prisma.js";

// Removes everything that is not a DEMO sample shipment.
const shipments = await prisma.shipment.deleteMany({
  where: {
    OR: [{ reference: null }, { NOT: { reference: { startsWith: "DEMO-" } } }],
  },
});
// Documents never attached to a shipment.
const loose = await prisma.document.deleteMany({ where: { shipmentId: null } });

console.log(`Removed ${shipments.count} shipments and ${loose.count} loose documents`);
await prisma.$disconnect();
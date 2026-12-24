import { prisma } from "../lib/prisma.js";

// Wipes every shipment and document. Local development only.
if (!process.env.DATABASE_URL?.includes("localhost")) {
  throw new Error("Refusing to run: this is not a local database");
}

const shipments = await prisma.shipment.deleteMany();
const documents = await prisma.document.deleteMany();
console.log(`Removed ${shipments.count} shipments and ${documents.count} documents`);
await prisma.$disconnect();
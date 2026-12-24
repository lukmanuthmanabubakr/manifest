import { prisma } from "../lib/prisma.js";
import { setDocumentStatus } from "../services/audit.js";

// Test helper: marks one packing list as failed so the Retry button can be tried.
if (!process.env.DATABASE_URL?.includes("localhost")) {
  throw new Error("Refusing to run: this is not a local database");
}

const ref = process.argv[2] ?? "DEMO-C";
const doc = await prisma.document.findFirst({
  where: { shipment: { reference: ref }, type: "PACKING_LIST" },
  select: { id: true },
});
if (!doc) throw new Error(`No packing list found in ${ref}`);

await setDocumentStatus(doc.id, "FAILED", "test:script", {
  errorMessage: "Forced failure for testing",
});
console.log(`Marked the packing list in ${ref} as FAILED`);
await prisma.$disconnect();
process.exit(0);
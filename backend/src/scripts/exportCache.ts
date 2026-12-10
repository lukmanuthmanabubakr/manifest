import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { prisma } from "../lib/prisma.js";
import { extractionProvider } from "../ai/index.js";
import { cacheKey } from "../ai/cache.js";

const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];
const hashOf = new Map<string, string>();
for (const letter of ["a", "b", "c"]) {
  for (const name of FILES) {
    const hash = createHash("sha256")
      .update(readFileSync(`../samples/shipment-${letter}/${name}`))
      .digest("hex");
    hashOf.set(hash, `shipment-${letter}/${name}`);
  }
}

// Keep only answers from the current provider, model and prompt version.
const version = cacheKey("classify").split(":").pop();
const prefix = `${extractionProvider.name}:${extractionProvider.model}:`;
const isCurrent = (key: string) => key.startsWith(prefix) && key.endsWith(`:${version}`);

const rows = (
  await prisma.aiCache.findMany({
    where: {
      OR: [
        { fileHash: { in: [...hashOf.keys()] } },
        { cacheKey: { contains: "explain" } },
      ],
    },
    orderBy: [{ fileHash: "asc" }, { cacheKey: "asc" }],
  })
).filter((r) => isCurrent(r.cacheKey));

console.log("Cached answers per sample file:");
for (const [hash, name] of hashOf) {
  const count = rows.filter((r) => r.fileHash === hash).length;
  console.log(`  ${name}: ${count}${count === 0 ? "   <-- MISSING" : ""}`);
}
const explanations = rows.filter((r) => r.cacheKey.includes("explain")).length;
console.log(`Polished explanations: ${explanations}`);

writeFileSync(
  "../samples/ai-cache.json",
  JSON.stringify(
    rows.map(({ fileHash, cacheKey, result }) => ({ fileHash, cacheKey, result })),
    null,
    2,
  ),
);
console.log(`Saved ${rows.length} rows to samples/ai-cache.json`);
await prisma.$disconnect();
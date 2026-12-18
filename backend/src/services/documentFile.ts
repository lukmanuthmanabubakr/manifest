import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/errors.js";

export async function getDocumentFile(id: string) {
  const doc = await prisma.document.findUnique({
    where: { id },
    select: { filename: true, mimeType: true, content: true },
  });
  if (!doc) throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found");
  return doc;
}
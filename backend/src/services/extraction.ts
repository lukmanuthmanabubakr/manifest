import { prisma } from '../lib/prisma.js';
import { scoreField } from '../ai/normalize.js';
import type { Extraction } from '../ai/schemas.js';

interface FieldRow {
  documentId: string;
  name: string;
  rawValue: string;
  value: string | null;
  confidence: number;
  page: number;
}

function toFieldRows(documentId: string, extraction: Extraction) {
  const rows: FieldRow[] = [];
  const add = (rowName: string, kindName: string, field: Extraction['fields'][string]) => {
    const scored = scoreField(kindName, field);
    rows.push({
      documentId,
      name: rowName,
      rawValue: field.raw ?? '',
      value: scored.value,
      confidence: scored.confidence,
      page: field.page,
    });
  };

  for (const [name, field] of Object.entries(extraction.fields)) add(name, name, field);
  extraction.lines.forEach((line, i) => {
    for (const [name, field] of Object.entries(line)) add(`lines.${i}.${name}`, name, field);
  });
  return rows;
}

// Replaces any earlier rows, so a retry or a re-run never hits the unique name rule.
export async function saveExtractedFields(documentId: string, extraction: Extraction) {
  const rows = toFieldRows(documentId, extraction);
  await prisma.$transaction([
    prisma.extractedField.deleteMany({ where: { documentId } }),
    prisma.extractedField.createMany({ data: rows }),
  ]);
  return rows.length;
}
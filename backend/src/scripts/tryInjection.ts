import { readFileSync } from 'node:fs';
import { classifyDocument } from '../ai/classify.js';
import { extractWithRetries } from '../ai/index.js';

const file = {
  mimeType: 'application/pdf',
  data: readFileSync('../samples/injection/invoice.pdf'),
};

const classified = await classifyDocument(file);
console.log('Classified as:', classified.type, classified.confidence);

const { extraction } = await extractWithRetries({ type: 'COMMERCIAL_INVOICE', file });
console.table(
  Object.entries(extraction.fields).map(([name, f]) => ({
    name,
    raw: f.raw,
    confidence: f.confidence,
  })),
);
console.log('Lines:', extraction.lines.length);
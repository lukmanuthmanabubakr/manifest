import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';

interface Cell {
  value: string | null;
  confidence: number;
}

// "lines.2.quantity" -> { index: 2, field: "quantity" }
function parseLine(name: string) {
  const m = /^lines\.(\d+)\.(.+)$/.exec(name);
  return m ? { index: Number(m[1]), field: m[2] } : null;
}

export async function buildExport(shipmentId: string) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    select: {
      id: true,
      reference: true,
      status: true,
      documents: {
        where: { status: 'EXTRACTED' },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          filename: true,
          type: true,
          fields: {
            select: { name: true, value: true, confidence: true },
            orderBy: { name: 'asc' },
          },
        },
      },
    },
  });
  if (!shipment) throw new AppError(404, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
  if (shipment.status !== 'APPROVED') {
    throw new AppError(409, 'NOT_APPROVED', 'Only an approved shipment can be exported');
  }

  const approval = await prisma.reviewAction.findFirst({
    where: { shipmentId, action: 'APPROVE_SHIPMENT' },
    orderBy: { createdAt: 'desc' },
  });
  const [edits, dismissed, stillOpen] = await Promise.all([
    prisma.reviewAction.count({ where: { shipmentId, action: 'EDIT_FIELD' } }),
    prisma.discrepancy.count({ where: { shipmentId, status: 'REJECTED' } }),
    prisma.discrepancy.count({ where: { shipmentId, status: 'OPEN' } }),
  ]);

  const documents = shipment.documents.map((doc) => {
    const fields: Record<string, Cell> = {};
    const lines = new Map<number, Record<string, Cell>>();
    for (const f of doc.fields) {
      const cell = { value: f.value, confidence: f.confidence };
      const line = parseLine(f.name);
      if (!line) fields[f.name] = cell;
      else lines.set(line.index, { ...(lines.get(line.index) ?? {}), [line.field]: cell });
    }
    const ordered = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => l);
    return { id: doc.id, filename: doc.filename, type: doc.type, fields, lines: ordered };
  });

  return {
    shipmentId: shipment.id,
    reference: shipment.reference,
    status: shipment.status,
    approval: {
      approvedBy: approval?.reviewer ?? null,
      approvedAt: approval?.createdAt ?? null,
      overrideReason: approval?.note ?? null,
      fieldsEdited: edits,
      findingsDismissed: dismissed,
      findingsStillOpen: stillOpen,
    },
    documents,
  };
}

type Exported = Awaited<ReturnType<typeof buildExport>>;

// Document text is untrusted: stop spreadsheets from running it as a formula.
function cell(text: string | number | null) {
  let s = text === null ? '' : String(text);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(data: Exported) {
  const rows = [['shipment_id', 'document_type', 'filename', 'line', 'field', 'value', 'confidence']];
  for (const doc of data.documents) {
    const add = (line: number | '', field: string, c: Cell) =>
      rows.push([data.shipmentId, doc.type, doc.filename, String(line), field, c.value ?? '', String(c.confidence)]);
    for (const [field, c] of Object.entries(doc.fields)) add('', field, c);
    doc.lines.forEach((l, i) => {
      for (const [field, c] of Object.entries(l)) add(i + 1, field, c);
    });
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
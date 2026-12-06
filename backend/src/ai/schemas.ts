import { z } from 'zod';

// One source of truth: the prompt, the validation and the saved rows all use these lists.
export const FIELD_SPECS = {
  COMMERCIAL_INVOICE: {
    fields: [
      'invoiceNumber', 'invoiceDate', 'sellerName', 'sellerAddress',
      'consigneeName', 'consigneeAddress', 'currency', 'containerNumber',
      'totalQuantity', 'totalAmount',
    ],
    lineFields: ['description', 'quantity', 'unitPrice', 'amount'],
  },
  PACKING_LIST: {
    fields: [
      'packingRef', 'date', 'consigneeName', 'containerNumber',
      'totalQuantity', 'totalNetWeight', 'totalGrossWeight',
    ],
    lineFields: ['description', 'quantity', 'netWeight', 'grossWeight'],
  },
  BILL_OF_LADING: {
    fields: [
      'blNumber', 'date', 'shipperName', 'shipperAddress', 'consigneeName', 'consigneeAddress',
      'portOfLoading', 'portOfDischarge', 'vessel', 'containerNumber',
      'totalQuantity', 'grossWeight',
    ],
    lineFields: ['description', 'quantity', 'grossWeight'],
  },
} as const;

export type ExtractableType = keyof typeof FIELD_SPECS;

// What the AI returns for one field: the text as printed, how sure it is, and the page.
export const fieldSchema = z.object({
  raw: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  page: z.number().int().min(1).default(1),
});

const fieldGroup = (names: readonly string[]) =>
  z.strictObject(Object.fromEntries(names.map((name) => [name, fieldSchema])));

// Strict: every field must be present (raw null if absent) and no unknown keys are allowed.
export function extractionSchemaFor(type: ExtractableType) {
  const spec = FIELD_SPECS[type];
  return z.strictObject({
    fields: fieldGroup(spec.fields),
    lines: z.array(fieldGroup(spec.lineFields)),
  });
}

export type Extraction = z.infer<ReturnType<typeof extractionSchemaFor>>;
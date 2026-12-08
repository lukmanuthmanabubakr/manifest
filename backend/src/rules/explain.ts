import type { DiscrepancyType } from '../generated/prisma/enums.js';

// Why each kind of mismatch matters and what a person should do about it.
const ADVICE: Record<DiscrepancyType, string> = {
  WEIGHT_MISMATCH:
    'Carriers and customs rely on the declared weight, so confirm the correct figure and fix the document that is wrong.',
  CONSIGNEE_SPELLING:
    'A misspelt consignee name can hold up customs clearance. Confirm the correct spelling and fix the document that is wrong.',
  QUANTITY_MISMATCH:
    'Duties and delivery checks depend on the quantity, so confirm the true count before the goods ship.',
  INVALID_CONTAINER:
    'A container number that fails its check digit is almost always a typing mistake, and the container cannot be tracked or released until it is right.',
  TOTAL_MISMATCH:
    'Customs duties and payment are based on the invoice total, which must equal the sum of its lines. Ask the seller for a corrected invoice.',
};

export const explainByTemplate = (finding: { type: DiscrepancyType; message: string }) =>
  `${finding.message}. ${ADVICE[finding.type]}`;
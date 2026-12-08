import type { DiscrepancyType } from '../generated/prisma/enums.js';
import type { Severity } from './types.js';

export interface RulesConfig {
  // How serious each kind of finding is. Reviewers see HIGH first.
  severity: Record<DiscrepancyType, Severity>;
  tolerances: {
    weightPercent: number; // weights may differ by this much before we flag them
    amountCents: number; // money must match to within this many cents
    nameMaxEdits: number; // names this close but not equal count as a spelling slip
  };
}

export const defaultConfig: RulesConfig = {
  severity: {
    WEIGHT_MISMATCH: 'HIGH',
    CONSIGNEE_SPELLING: 'MEDIUM',
    QUANTITY_MISMATCH: 'HIGH',
    INVALID_CONTAINER: 'HIGH',
    TOTAL_MISMATCH: 'HIGH',
  },
  tolerances: {
    weightPercent: 1,
    amountCents: 1,
    nameMaxEdits: 2,
  },
};

// Per-client settings: change only what differs, everything else stays default.
export function configWith(overrides: {
  severity?: Partial<RulesConfig['severity']>;
  tolerances?: Partial<RulesConfig['tolerances']>;
}): RulesConfig {
  return {
    severity: { ...defaultConfig.severity, ...overrides.severity },
    tolerances: { ...defaultConfig.tolerances, ...overrides.tolerances },
  };
}
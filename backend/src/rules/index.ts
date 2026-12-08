import { consigneeRule } from './consignee.js';
import { containerRule } from './container.js';
import { quantityRule } from './quantity.js';
import { totalRule } from './total.js';
import type { Finding, Rule, RuleContext } from './types.js';
import { weightRule } from './weight.js';

export const rules: Rule[] = [weightRule, consigneeRule, quantityRule, containerRule, totalRule];

export const runRules = (ctx: RuleContext): Finding[] => rules.flatMap((rule) => rule(ctx));
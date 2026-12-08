import type { Finding, Rule, RuleContext } from './types.js';
import { weightRule } from './weight.js';

export const rules: Rule[] = [weightRule];

export const runRules = (ctx: RuleContext): Finding[] => rules.flatMap((rule) => rule(ctx));
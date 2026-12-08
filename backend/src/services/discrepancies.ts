import { prisma } from "../lib/prisma.js";
import { defaultConfig, type RulesConfig } from "../rules/config.js";
import { runRules } from "../rules/index.js";
import { loadShipmentDocuments } from "../rules/load.js";
import { explainByTemplate } from "../rules/explain.js";

const key = (d: {
  type: string;
  expected: string | null;
  found: string | null;
}) => `${d.type}|${d.expected}|${d.found}`;

export async function checkShipment(
  shipmentId: string,
  config: RulesConfig = defaultConfig,
) {
  const documents = await loadShipmentDocuments(shipmentId);
  const findings = runRules({ documents, config });

  return prisma.$transaction(async (tx) => {
    // Open findings are rebuilt on every run. Ones a person already decided on are kept.
    const decided = await tx.discrepancy.findMany({
      where: { shipmentId, status: { not: "OPEN" } },
      select: { type: true, expected: true, found: true },
    });
    const seen = new Set(decided.map(key));
    await tx.discrepancy.deleteMany({ where: { shipmentId, status: "OPEN" } });

    let created = 0;
    for (const f of findings) {
      if (seen.has(key(f))) continue;
      await tx.discrepancy.create({
        data: {
          shipmentId,
          type: f.type,
          severity: f.severity,
          message: f.message,
          explanation: explainByTemplate(f),
          expected: f.expected,
          found: f.found,
          fields: { connect: f.fields.map((field) => ({ id: field.id })) },
        },
      });
      created++;
    }

    await tx.auditLog.create({
      data: {
        entity: "Shipment",
        entityId: shipmentId,
        action: "RULES_RUN",
        actor: "system:rules",
        details: { findings: findings.length, created },
      },
    });

    return tx.discrepancy.findMany({
      where: { shipmentId },
      orderBy: { severity: "desc" },
      select: {
        type: true,
        severity: true,
        status: true,
        expected: true,
        found: true,
        message: true,
        explanation: true,
      },
    });
  });
}

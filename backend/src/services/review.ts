import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';

// A reviewer corrects one extracted field. The reason is required.
export async function editField(fieldId: string, newValue: string, reason: string, reviewer: string) {
  return prisma.$transaction(async (tx) => {
    const field = await tx.extractedField.findUnique({
      where: { id: fieldId },
      include: { document: { select: { shipmentId: true } } },
    });
    if (!field) throw new AppError(404, 'FIELD_NOT_FOUND', 'Field not found');

    const shipmentId = field.document.shipmentId;
    if (!shipmentId) {
      throw new AppError(409, 'NO_SHIPMENT', 'Attach the document to a shipment before editing');
    }

    const shipment = await tx.shipment.findUnique({
      where: { id: shipmentId },
      select: { status: true },
    });
    if (shipment?.status === 'APPROVED') {
      throw new AppError(409, 'SHIPMENT_LOCKED', 'An approved shipment cannot be edited');
    }

    const before = field.value;
    if (before === newValue) {
      throw new AppError(400, 'NO_CHANGE', 'The new value is the same as the current one');
    }

    // A person has checked this value, so confidence becomes 1.
    const updated = await tx.extractedField.update({
      where: { id: fieldId },
      data: { value: newValue, confidence: 1 },
      select: { id: true, name: true, value: true, confidence: true, documentId: true },
    });

    await tx.reviewAction.create({
      data: {
        shipmentId,
        fieldId,
        action: 'EDIT_FIELD',
        reviewer,
        note: reason,
        previousValue: before,
        newValue,
      },
    });

    await tx.auditLog.create({
      data: {
        entity: 'ExtractedField',
        entityId: fieldId,
        action: 'FIELD_EDITED',
        actor: `reviewer:${reviewer}`,
        details: { shipmentId, name: field.name, before, after: newValue, reason },
      },
    });

    return { field: updated, shipmentId };
  });
}


// A reviewer dismisses a finding as a false alarm. The reason is required.
export async function dismissDiscrepancy(discrepancyId: string, reason: string, reviewer: string) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.discrepancy.findUnique({
      where: { id: discrepancyId },
      include: { shipment: { select: { status: true } } },
    });
    if (!found) throw new AppError(404, 'DISCREPANCY_NOT_FOUND', 'Discrepancy not found');

    if (found.shipment.status === 'APPROVED') {
      throw new AppError(409, 'SHIPMENT_LOCKED', 'An approved shipment cannot be changed');
    }
    if (found.status !== 'OPEN') {
      throw new AppError(409, 'ALREADY_DECIDED', 'This finding has already been decided');
    }

    const updated = await tx.discrepancy.update({
      where: { id: discrepancyId },
      data: { status: 'REJECTED' },
      select: { id: true, type: true, status: true, severity: true },
    });

    await tx.reviewAction.create({
      data: {
        shipmentId: found.shipmentId,
        discrepancyId,
        action: 'REJECT',
        reviewer,
        note: reason,
        previousValue: 'OPEN',
        newValue: 'REJECTED',
      },
    });

    await tx.auditLog.create({
      data: {
        entity: 'Discrepancy',
        entityId: discrepancyId,
        action: 'DISCREPANCY_DISMISSED',
        actor: `reviewer:${reviewer}`,
        details: { shipmentId: found.shipmentId, type: found.type, reason },
      },
    });

    return updated;
  });
}
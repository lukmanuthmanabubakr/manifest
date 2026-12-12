import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { hasValidKey } from "./apiKey.js";

const SHIPMENT_PATH = /^\/shipments\/([0-9a-f-]{36})(?:\/|$)/i;
const DOCUMENT_PATH = /^\/documents\/([0-9a-f-]{36})(?:\/|$)/i;

// Visitors without a key may only read shipments whose reference starts with DEMO-.
// Anything else answers 404, so a stranger cannot even tell it exists.
export async function limitAnonymousReads(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.method !== "GET" || hasValidKey(req)) return next();

    // Lists read this flag and filter themselves.
    res.locals.demoOnly = true;

    const shipmentId = SHIPMENT_PATH.exec(req.path)?.[1];
    const documentId = DOCUMENT_PATH.exec(req.path)?.[1];
    if (!shipmentId && !documentId) return next();

    let reference: string | null | undefined;
    if (shipmentId) {
      const row = await prisma.shipment.findUnique({
        where: { id: shipmentId },
        select: { reference: true },
      });
      reference = row?.reference;
    } else if (documentId) {
      const row = await prisma.document.findUnique({
        where: { id: documentId },
        select: { shipment: { select: { reference: true } } },
      });
      reference = row?.shipment?.reference;
    }

    if (!reference?.startsWith("DEMO-")) {
      return next(new AppError(404, "NOT_FOUND", "Not found"));
    }
    next();
  } catch (err) {
    next(err);
  }
}
import { Router } from "express";
import { z } from "zod";
import { getDocumentFile } from "../services/documentFile.js";
import { upload } from "../middleware/upload.js";
import {
  getDocument,
  listDocuments,
  saveDocument,
} from "../services/documents.js";
import { AppError } from "../lib/errors.js";
import { assignShipment } from "../services/assignment.js";
import { enqueueValidationIfReady } from "../services/validation.js";
import { retryExtraction } from "../services/retry.js";
import { correctType, CHOOSABLE_TYPES } from "../services/typeCorrection.js";
import { reviewerOf } from "../lib/reviewer.js";
import { verifyFile } from "../middleware/verifyFile.js";
import { cleanFileName } from "../lib/fileName.js";
import { documentLogger } from "../lib/logger.js";

export const documentsRouter = Router();

// Form tools send an empty box as "", which should mean "not provided".
const bodySchema = z.object({
  shipmentId: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.string().uuid().optional(),
  ),
});
const idSchema = z.object({ id: z.string().uuid() });
const querySchema = z.object({
  status: z
    .enum([
      "UPLOADED",
      "QUEUED",
      "PROCESSING",
      "EXTRACTED",
      "NEEDS_REVIEW",
      "FAILED",
    ])
    .optional(),
});

documentsRouter.post(
  "/",
  upload.single("file"),
  verifyFile,
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(
          400,
          "FILE_REQUIRED",
          'Attach a file in the "file" field',
        );
        return;
      }
      const { shipmentId } = bodySchema.parse(req.body ?? {});
      req.file.originalname = cleanFileName(req.file.originalname);
      const { document, duplicate } = await saveDocument(req.file, shipmentId);
      documentLogger(document.id).info(
        { filename: document.filename, sizeBytes: document.sizeBytes },
        duplicate
          ? "duplicate upload, returned existing record"
          : "document uploaded and queued",
      );
      res.status(duplicate ? 200 : 201).json({ ...document, duplicate });
    } catch (err) {
      next(err);
    }
  },
);

documentsRouter.get("/", async (req, res, next) => {
  try {
    const { status } = querySchema.parse(req.query);
    res.json(await listDocuments(status, res.locals.demoOnly === true));
  } catch (err) {
    next(err);
  }
});

documentsRouter.get("/:id", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const document = await getDocument(id);
    if (!document) {
      throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document does not exist");
      return;
    }
    res.json(document);
  } catch (err) {
    next(err);
  }
});

documentsRouter.patch("/:id/shipment", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { shipmentId } = z
      .object({ shipmentId: z.string().uuid().nullable() })
      .parse(req.body);
    const document = await assignShipment(id, shipmentId, "user:api");
    await enqueueValidationIfReady(shipmentId);
    res.json(document);
  } catch (err) {
    next(err);
  }
});

documentsRouter.get("/:id/file", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const file = await getDocumentFile(id);
    res.setHeader("Content-Type", file.mimeType);
    // inline means show it in the browser instead of downloading
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.filename.replace(/"/g, "")}"`,
    );
    res.send(Buffer.from(file.content));
  } catch (err) {
    next(err);
  }
});

documentsRouter.post("/:id/retry", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { reason } = z
      .object({ reason: z.string().trim().min(3).max(500) })
      .parse(req.body ?? {});
    res.status(202).json(await retryExtraction(id, reason, reviewerOf(req)));
  } catch (err) {
    next(err);
  }
});

documentsRouter.patch("/:id/type", async (req, res, next) => {
  try {
    const { id } = idSchema.parse(req.params);
    const { type } = z
      .object({ type: z.enum(CHOOSABLE_TYPES) })
      .parse(req.body ?? {});
    res.status(202).json(await correctType(id, type, reviewerOf(req)));
  } catch (err) {
    next(err);
  }
})

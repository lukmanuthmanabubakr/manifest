import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app } from "../app.js";
import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import "../queue/worker.js";
import "../queue/validationWorker.js";

const AUTH = { "X-API-Key": "test-key", "X-Reviewer": "Amaka" };
const DIR = resolve("../samples/shipment-b");
const FILES = ["invoice.pdf", "packing-list.pdf", "bill-of-lading.pdf"];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Waits until the shipment has had at least `runs` rules runs.
async function waitForRuns(shipmentId: string, runs: number) {
  for (let i = 0; i < 50; i++) {
    const count = await prisma.auditLog.count({
      where: { entity: "Shipment", entityId: shipmentId, action: "RULES_RUN" },
    });
    if (count >= runs) return;
    await sleep(1000);
  }
  throw new Error("Rules did not finish in time");
}

describe("full review flow", () => {
  let shipmentId = "";

  beforeAll(async () => {
    // Safety: never wipe anything except the test database.
    if (!process.env.DATABASE_URL?.includes("manifest_test")) {
      throw new Error("Refusing to run: not the test database");
    }
    await prisma.shipment.deleteMany();
    await prisma.document.deleteMany();

    // Saved AI answers, so the sample files need no real AI calls.
    const saved = JSON.parse(
      readFileSync("../samples/ai-cache.json", "utf8"),
    ) as {
      fileHash: string;
      cacheKey: string;
      result: Prisma.InputJsonValue;
    }[];
    for (const row of saved) {
      await prisma.aiCache.upsert({
        where: {
          fileHash_cacheKey: { fileHash: row.fileHash, cacheKey: row.cacheKey },
        },
        create: row,
        update: { result: row.result },
      });
    }
  });

  it("refuses a write without the API key", async () => {
    const res = await request(app).post("/shipments").send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_API_KEY");
  });

  it("creates a shipment and uploads three documents", async () => {
    const created = await request(app)
      .post("/shipments")
      .set(AUTH)
      .send({ reference: "TEST-FLOW" });
    expect(created.status).toBe(201);
    shipmentId = created.body.id;

    for (const name of FILES) {
      const res = await request(app)
        .post("/documents")
        .set(AUTH)
        .field("shipmentId", shipmentId)
        .attach("file", resolve(DIR, name));
      expect(res.status).toBe(201);
    }
  });

  it("extracts and validates, flagging the weight mismatch", async () => {
    await waitForRuns(shipmentId, 1);
    const docs = await prisma.document.findMany({ where: { shipmentId } });
    expect(docs).toHaveLength(3);
    expect(docs.every((d) => d.status === "EXTRACTED")).toBe(true);

    const open = await prisma.discrepancy.findMany({
      where: { shipmentId, status: "OPEN" },
    });
    expect(open.map((d) => d.type)).toContain("WEIGHT_MISMATCH");
  });

  it("blocks approval and export while critical findings are open", async () => {
    const approve = await request(app)
      .post(`/shipments/${shipmentId}/approve`)
      .set(AUTH)
      .send({});
    expect(approve.status).toBe(409);
    expect(approve.body.error.code).toBe("CRITICAL_OPEN");

    const exp = await request(app)
      .get(`/shipments/${shipmentId}/export?format=json`)
      .set(AUTH);
    expect(exp.status).toBe(409);
    expect(exp.body.error.code).toBe("NOT_APPROVED");
  });

  it("edits the weight and the mismatch clears by itself", async () => {
    const field = await prisma.extractedField.findFirstOrThrow({
      where: {
        name: "grossWeight",
        document: { shipmentId, type: "BILL_OF_LADING" },
      },
    });
    const res = await request(app)
      .patch(`/fields/${field.id}`)
      .set(AUTH)
      .send({ value: "9230.5", reason: "Checked the scan, weight was misread" });
    expect(res.status).toBe(200);

    await waitForRuns(shipmentId, 2);
    const weight = await prisma.discrepancy.findMany({
      where: { shipmentId, type: "WEIGHT_MISMATCH", status: "OPEN" },
    });
    expect(weight).toHaveLength(0);
  });

  it("dismisses a finding once and refuses a second dismissal", async () => {
    const target = await prisma.discrepancy.findFirstOrThrow({
      where: { shipmentId, type: "CONSIGNEE_SPELLING", status: "OPEN" },
    });
    const body = { reason: "Both spellings are on file for this customer" };

    const first = await request(app)
      .post(`/discrepancies/${target.id}/dismiss`)
      .set(AUTH)
      .send(body);
    expect(first.status).toBe(200);

    const second = await request(app)
      .post(`/discrepancies/${target.id}/dismiss`)
      .set(AUTH)
      .send(body);
    expect(second.status).toBe(409);
  });

  it("approves with an override reason", async () => {
    const res = await request(app)
      .post(`/shipments/${shipmentId}/approve`)
      .set(AUTH)
      .send({ overrideReason: "Customer confirmed the figures by phone" });
    expect(res.status).toBe(200);

    const shipment = await prisma.shipment.findUniqueOrThrow({
      where: { id: shipmentId },
    });
    expect(shipment.status).toBe("APPROVED");
  });

  it("exports JSON and CSV after approval", async () => {
    const json = await request(app)
      .get(`/shipments/${shipmentId}/export?format=json`)
      .set(AUTH);
    expect(json.status).toBe(200);
    expect(JSON.stringify(json.body)).toContain("approval");

    const csv = await request(app)
      .get(`/shipments/${shipmentId}/export?format=csv`)
      .set(AUTH);
    expect(csv.status).toBe(200);
    expect(csv.headers["content-type"]).toContain("csv");
  });

  it("keeps a complete audit trail with the reviewer name", async () => {
    const res = await request(app)
      .get(`/shipments/${shipmentId}/audit`)
      .set(AUTH);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toContain("Amaka");
  });

  it("locks the data after approval", async () => {
    const field = await prisma.extractedField.findFirstOrThrow({
      where: { document: { shipmentId } },
    });
    const res = await request(app)
      .patch(`/fields/${field.id}`)
      .set(AUTH)
      .send({ value: "changed", reason: "Trying to change an approved shipment" });
    expect(res.status).toBeGreaterThanOrEqual(400);

    const after = await prisma.extractedField.findUniqueOrThrow({
      where: { id: field.id },
    });
    expect(after.value).not.toBe("changed");
  });
});
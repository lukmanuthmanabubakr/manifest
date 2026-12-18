import { documentPaths } from "./paths/documents.js";
import { reviewPaths } from "./paths/review.js";
import { shipmentPaths } from "./paths/shipments.js";
import { documentAssignPaths } from "./paths/assign.js";

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Manifest API",
    version: "0.1.0",
    description:
      "AI freight document processing. The AI proposes, a human approves. Reads are public for DEMO samples. Writes, and reads of anything else, need the X-API-Key header.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "System", description: "Service health" },
    { name: "Shipments", description: "Shipments and their findings" },
    { name: "Documents", description: "Upload and AI extraction" },
    { name: "Review", description: "Edit, dismiss, approve, audit, export" },
  ],
  components: {
    securitySchemes: {
      ApiKey: { type: "apiKey", in: "header", name: "X-API-Key" },
    },
    parameters: {
      Reviewer: {
        name: "X-Reviewer",
        in: "header",
        required: false,
        description: "Name recorded in the audit trail. Defaults to anonymous.",
        schema: { type: "string", maxLength: 60 },
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "SHIPMENT_NOT_FOUND" },
              message: { type: "string" },
            },
          },
        },
      },
      ShipmentSummary: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          reference: { type: "string", nullable: true, example: "DEMO-B" },
          status: {
            type: "string",
            enum: ["PENDING", "NEEDS_REVIEW", "APPROVED", "REJECTED"],
          },
          createdAt: { type: "string", format: "date-time" },
          documents: { type: "integer", example: 3 },
          processing: {
            type: "integer",
            example: 0,
            description: "Documents still being read",
          },
          openFindings: { type: "integer", example: 5 },
        },
      },
      ShipmentDetail: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          reference: { type: "string", nullable: true },
          status: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          documents: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                filename: { type: "string" },
                type: { type: "string", example: "BILL_OF_LADING" },
                status: { type: "string", example: "EXTRACTED" },
                fields: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string", format: "uuid" },
                      name: { type: "string", example: "grossWeight" },
                      value: { type: "string", nullable: true },
                      confidence: { type: "number", example: 0.95 },
                    },
                  },
                },
              },
            },
          },
          discrepancies: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                type: { type: "string", example: "WEIGHT_MISMATCH" },
                severity: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
                status: {
                  type: "string",
                  enum: ["OPEN", "ACCEPTED", "REJECTED"],
                },
                expected: { type: "string", nullable: true },
                found: { type: "string", nullable: true },
                explanation: { type: "string", nullable: true },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Check the API, database and Redis",
        responses: {
          "200": {
            description: "Everything is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    database: { type: "string", example: "up" },
                    redis: { type: "string", example: "up" },
                  },
                },
              },
            },
          },
          "503": { description: "Database or Redis is down" },
        },
      },
    },
    ...shipmentPaths,
    ...documentPaths,
    ...reviewPaths,
    ...documentAssignPaths,
  },
};

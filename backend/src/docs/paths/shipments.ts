const errorResponse = {
  description: "Error",
  content: {
    "application/json": { schema: { $ref: "#/components/schemas/Error" } },
  },
};

const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};

export const shipmentPaths = {
  "/shipments": {
    get: {
      tags: ["Shipments"],
      summary: "List shipments",
      description:
        "Latest 50 shipments with document and open finding counts. Without an API key, only DEMO samples are returned.",
      responses: {
        "200": {
          description: "Shipments, newest first",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/ShipmentSummary" },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ["Shipments"],
      summary: "Create a shipment",
      description:
        "Creates an empty shipment. The reference is optional. Documents can be attached later.",
      security: [{ ApiKey: [] }],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: { reference: { type: "string", example: "SHP-1001" } },
            },
          },
        },
      },
      responses: {
        "201": { description: "The new shipment" },
        "400": errorResponse,
        "401": { description: "Missing or wrong API key" },
      },
    },
  },
  "/shipments/{id}": {
    get: {
      tags: ["Shipments"],
      summary: "Get one shipment with its documents, fields and findings",
      parameters: [idParam],
      responses: {
        "200": {
          description: "The shipment",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ShipmentDetail" },
            },
          },
        },
        "404": errorResponse,
      },
    },
  },
};
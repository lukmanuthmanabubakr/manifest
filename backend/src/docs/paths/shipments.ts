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
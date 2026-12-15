export const documentAssignPaths = {
  "/documents/{id}/shipment": {
    patch: {
      tags: ["Documents"],
      summary: "Move a document to a shipment, or detach it",
      description:
        "Send a shipmentId to attach the document, or null to detach it. Checks run automatically once the shipment has an invoice, packing list and bill of lading, all extracted.",
      security: [{ ApiKey: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["shipmentId"],
              properties: {
                shipmentId: { type: "string", format: "uuid", nullable: true },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "The updated document" },
        "400": {
          description: "Invalid body",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Error" },
            },
          },
        },
        "401": { description: "Missing or wrong API key" },
        "404": {
          description: "Document or shipment not found",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Error" },
            },
          },
        },
      },
    },
  },
};
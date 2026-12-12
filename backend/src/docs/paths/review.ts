const errorResponse = (description: string) => ({
  description,
  content: {
    "application/json": { schema: { $ref: "#/components/schemas/Error" } },
  },
});

const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};

const reviewer = { $ref: "#/components/parameters/Reviewer" };
const secured = [{ ApiKey: [] }];

export const reviewPaths = {
  "/fields/{id}": {
    patch: {
      tags: ["Review"],
      summary: "Correct an extracted field",
      description:
        "Records the old and new value with your reason in the audit trail, then re-runs the checks on the shipment. Locked once the shipment is approved.",
      security: secured,
      parameters: [idParam, reviewer],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["value", "reason"],
              properties: {
                value: { type: "string", example: "9230.5" },
                reason: {
                  type: "string",
                  example: "Corrected to match the packing list",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "The updated field" },
        "400": errorResponse("Invalid body, or the value did not change"),
        "401": errorResponse("Missing or wrong API key"),
        "404": errorResponse("Field not found"),
        "409": errorResponse("Shipment is already approved"),
      },
    },
  },
  "/discrepancies/{id}/dismiss": {
    post: {
      tags: ["Review"],
      summary: "Dismiss a finding as a false alarm",
      security: secured,
      parameters: [idParam, reviewer],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["reason"],
              properties: {
                reason: {
                  type: "string",
                  example: "Reviewed with the client, spelling accepted",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "The finding, now with status REJECTED" },
        "401": errorResponse("Missing or wrong API key"),
        "404": errorResponse("Finding not found"),
        "409": errorResponse("Already decided, or the shipment is approved"),
      },
    },
  },
  "/shipments/{id}/approve": {
    post: {
      tags: ["Review"],
      summary: "Approve a shipment",
      description:
        "Refused while critical findings are open, unless an override reason is given. The override is recorded in the audit trail.",
      security: secured,
      parameters: [idParam, reviewer],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                overrideReason: {
                  type: "string",
                  example: "Client confirmed corrections will follow",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "Approved. Includes whether it was overridden." },
        "401": errorResponse("Missing or wrong API key"),
        "404": errorResponse("Shipment not found"),
        "409": errorResponse(
          "CRITICAL_OPEN, ALREADY_APPROVED or NOT_VALIDATED",
        ),
      },
    },
  },
  "/shipments/{id}/audit": {
    get: {
      tags: ["Review"],
      summary: "Full audit trail of a shipment",
      description:
        "Every change in time order: who, when, before and after, and the reason.",
      parameters: [idParam],
      responses: {
        "200": { description: "Audit entries, oldest first" },
        "404": errorResponse("Shipment not found"),
      },
    },
  },
  "/shipments/{id}/export": {
    get: {
      tags: ["Review"],
      summary: "Export an approved shipment",
      parameters: [
        idParam,
        {
          name: "format",
          in: "query",
          required: false,
          schema: { type: "string", enum: ["json", "csv"], default: "json" },
        },
      ],
      responses: {
        "200": {
          description: "Clean data with approval details",
          content: { "application/json": {}, "text/csv": {} },
        },
        "404": errorResponse("Shipment not found"),
        "409": errorResponse("Shipment is not approved yet"),
      },
    },
  },
};
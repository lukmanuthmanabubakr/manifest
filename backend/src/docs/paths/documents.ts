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

const statuses = [
  "UPLOADED",
  "QUEUED",
  "PROCESSING",
  "EXTRACTED",
  "NEEDS_REVIEW",
  "FAILED",
];

export const documentPaths = {
  "/documents": {
    post: {
      tags: ["Documents"],
      summary: "Upload a freight document",
      description:
        "Send a PDF or image. The AI classifies it and a background worker extracts its fields. When the invoice, packing list and bill of lading of one shipment are all extracted, the checks run on their own. Uploading the same file twice returns the existing record.",
      security: secured,
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["file"],
              properties: {
                file: { type: "string", format: "binary" },
                shipmentId: {
                  type: "string",
                  format: "uuid",
                  description: "Optional. Attach the document to a shipment.",
                },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "New document saved and queued for the AI" },
        "200": { description: "Same file already uploaded. Existing record." },
        "400": errorResponse("No file, or the file type is not allowed"),
        "401": errorResponse("Missing or wrong API key"),
      },
    },
    get: {
      tags: ["Documents"],
      summary: "List documents",
      description:
        "Without an API key, only documents of DEMO samples are returned.",
      parameters: [
        {
          name: "status",
          in: "query",
          required: false,
          schema: { type: "string", enum: statuses },
        },
      ],
      responses: { "200": { description: "Documents, newest first" } },
    },
  },
  "/documents/{id}": {
    get: {
      tags: ["Documents"],
      summary: "Get one document",
      parameters: [idParam],
      responses: {
        "200": { description: "The document" },
        "404": errorResponse("Document not found"),
      },
    },
  },
  "/documents/{id}/retry": {
    post: {
      tags: ["Documents"],
      summary: "Run the AI extraction again",
      description:
        "Keeps the earlier result in the document history, clears the saved AI answer and asks the AI again. Edits made by reviewers on that document are replaced by the new result.",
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
                reason: { type: "string", example: "Scan was blurry" },
              },
            },
          },
        },
      },
      responses: {
        "202": { description: "Queued again" },
        "401": errorResponse("Missing or wrong API key"),
        "404": errorResponse("Document not found"),
        "409": errorResponse("Busy, or the shipment is approved"),
      },
    },
  },
};
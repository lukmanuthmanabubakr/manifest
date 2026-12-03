# Manifest: Specification

**Version:** 1.0 (3 December 2026)
**One line:** Manifest reads freight documents, checks them against each other, flags mismatches in plain English, lets a person approve, and exports clean data.

## 1. The demo flow (6 steps)

1. **Upload.** A user uploads a commercial invoice, a packing list or a bill of lading (PDF, scan or phone photo). A forwarded email is accepted as an uploaded file.
2. **Read.** The AI detects the document type and extracts the key fields with a confidence score for each.
3. **Check.** The rules engine compares the documents in one shipment against each other and against fixed rules.
4. **Flag.** Every mismatch is shown at its exact spot on the source document, with a plain English reason.
5. **Review.** A person edits, accepts or rejects each flag. The system never approves anything on its own. Every action is written to the audit log.
6. **Export.** After approval, the clean shipment leaves as JSON or CSV, or through a webhook.

## 2. The three document types

| Document | Key fields |
|---|---|
| Commercial invoice | Invoice number, date, seller, consignee, currency, line items (description, quantity, unit price), total |
| Packing list | Reference number, consignee, line items (description, quantity), gross weight, net weight, package count |
| Bill of lading | B/L number, shipper, consignee, container number, vessel, ports, gross weight, package count |

## 3. The five planted errors

| # | Error | How it is caught |
|---|---|---|
| 1 | Gross weight differs between packing list and bill of lading | Cross document comparison within a set tolerance |
| 2 | Consignee name spelled differently | Close match detection, flagged for a person, never silently fixed |
| 3 | Quantity differs between invoice and packing list | Line by line comparison |
| 4 | Container number is invalid | ISO 6346 check digit validation |
| 5 | Invoice total does not equal the sum of its lines | Arithmetic check |

## 4. Demo data

- **Shipment A:** contains all five errors.
- **Shipment B:** partly wrong, for variety.
- **Shipment C:** different units and formats, but all values match. It must raise zero flags.
- One extra document contains a hidden instruction aimed at the AI. The system must ignore it.
- Every document is generated. No real company paperwork is used.
- Each document exists in three forms: clean PDF, phone photo style scan, messy email version.

## 5. Success test

All five errors are caught on Shipment A. Shipment C raises no false alarms. The hidden instruction has no effect. A stranger can complete the demo without being told what to click.

## 6. Out of scope for the demo

Each item below is a custom build that can be quoted to a client later.

- User accounts and roles
- Several companies on one system
- Live inbound email
- Customs entries
- Product code (HS code) checks

## 7. Rules that cannot be broken

- The AI proposes, a human approves. No automatic approval.
- Fake documents only while on a free AI tier.
- Every AI answer must pass a strict schema (Zod) or it is rejected.
- Document text is treated as data, never as instructions.
- Results are cached by file hash. A daily cap limits AI calls.
- Keys live in `.env` and are never committed.

## 8. Stack

Node.js, TypeScript, Express, PostgreSQL with Prisma, Redis with BullMQ, Docker, Zod, Gemini API behind an `ExtractionProvider` interface, React with Vite and Tailwind.

## 9. Cut order if time runs short

Dashboard, then exports, then email notifications. Never cut the core flow: document in, errors caught, human approves.
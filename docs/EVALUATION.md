# Extraction accuracy against the answer key

Model: gemini-3.5-flash-lite. Run on 2026-12-06.

**244 of 248 fields correct (98.4%).**
Wrong fields: 4. Of those, 2 had confidence of 0.7 or more (the dangerous kind), and 2 had lower confidence and would be flagged for a human.

| Document | Fields | Wrong |
| --- | --- | --- |
| shipment-a/bill-of-lading.pdf | 21 | 0 |
| shipment-a/invoice.pdf | 22 | 0 |
| shipment-a/packing-list.pdf | 19 | 0 |
| shipment-b/bill-of-lading-photo.jpg | 21 | 0 |
| shipment-b/bill-of-lading.pdf | 21 | 0 |
| shipment-b/invoice-photo.jpg | 22 | 1 |
| shipment-b/invoice.pdf | 22 | 1 |
| shipment-b/packing-list-email.txt | 19 | 1 |
| shipment-b/packing-list.pdf | 19 | 0 |
| shipment-c/bill-of-lading.pdf | 21 | 0 |
| shipment-c/invoice.pdf | 22 | 1 |
| shipment-c/packing-list.pdf | 19 | 0 |

## Every wrong field

| Document | Field | Expected | Got | Printed text | Confidence |
| --- | --- | --- | --- | --- | --- |
| shipment-b/invoice-photo.jpg | totalQuantity | (none) | 250 | 250 | 0.95 |
| shipment-b/invoice.pdf | totalQuantity | (none) | 421 | 421 | 0 |
| shipment-b/packing-list-email.txt | containerNumber | VJDU8548898 | (none) |  | 0 |
| shipment-c/invoice.pdf | totalQuantity | (none) | 550 | 550 | 0.95 |

## Other notes

- None

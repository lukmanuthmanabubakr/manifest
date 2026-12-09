# Rules engine results against the answer key

Run on 2026-12-09. Each shipment is uploaded through the API, validated by the background job, and compared with its answer key.

**5 of 5 planted errors caught. 0 false alarms.**

| Shipment | Errors in key | Findings | Missed | False alarms | Result |
| --- | --- | --- | --- | --- | --- |
| A | 0 | 0 | 0 | 0 | pass |
| B | 5 | 5 | 0 | 0 | pass |
| C | 0 | 0 | 0 | 0 | pass |

## Shipment A

No discrepancies.

## Shipment B

- **HIGH** INVALID_CONTAINER: Container number VJDU8548899 fails the check digit test. It should end in 8. A container number that fails its check digit is almost always a typing mistake, and the container cannot be tracked or released until it is right.
- **HIGH** WEIGHT_MISMATCH: The gross weight on the packing list (9230.5 kg) differs by 4.0% from the bill of lading (9599.72 kg). Accurate weights are relied upon by carriers and customs. Please confirm the correct figure and update the incorrect document.
- **HIGH** TOTAL_MISMATCH: The invoice total of 24006.27 does not match the sum of its lines at 23756.27, resulting in a difference of 250.00. This matters because customs duties and payment are based on the invoice total, which must equal the sum of its lines. Please ask the seller for a corrected invoice.
- **HIGH** QUANTITY_MISMATCH: The invoice lists 97 for Cashew nuts, 25kg bags, while the packing list shows 87. This quantity impacts duties and delivery checks, so please verify the correct count prior to shipment.
- **MEDIUM** CONSIGNEE_SPELLING: The consignee name 'Doulas Group Trading GmbH' does not match the expected 'Douglas Group Trading GmbH'. This discrepancy can hold up customs clearance. Please confirm the correct spelling and fix the document that is wrong.

## Shipment C

No discrepancies.

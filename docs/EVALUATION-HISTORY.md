# Evaluation history

| Run | Result | What changed |
| --- | --- | --- |
| 1 | 244 of 248 (98.4%) | First run. Three misses: the AI added up line quantities on invoices that print no total quantity. One miss: our answer key wrongly expected a container number in the packing list email. |
| 2 | 248 of 248 (100%) | Prompt now forbids calculating or inferring values. Answer key corrected for the email. |

Caveat: the sample documents are synthetic and the prompt was tuned after run 1. Real client documents will be messier, so this number is a baseline, not a promise.

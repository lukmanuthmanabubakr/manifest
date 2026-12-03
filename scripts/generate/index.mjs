import { buildTruth } from './truth.mjs';
import { invoiceHtml, packingListHtml, billOfLadingHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';

const truth = buildTruth('A', 1001);

await renderPdfs([
  { html: invoiceHtml(truth), out: 'samples/shipment-a/invoice.pdf' },
  { html: packingListHtml(truth), out: 'samples/shipment-a/packing-list.pdf' },
  { html: billOfLadingHtml(truth), out: 'samples/shipment-a/bill-of-lading.pdf' },
]);
console.log('Done: three documents in samples/shipment-a');
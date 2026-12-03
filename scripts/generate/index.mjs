import { buildTruth } from './truth.mjs';
import { invoiceHtml, packingListHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';

const truth = buildTruth('A', 1001);

await renderPdfs([
  { html: invoiceHtml(truth), out: 'samples/shipment-a/invoice.pdf' },
  { html: packingListHtml(truth), out: 'samples/shipment-a/packing-list.pdf' },
]);
console.log('Done: invoice and packing list in samples/shipment-a');
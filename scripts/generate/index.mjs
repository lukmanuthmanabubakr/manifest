import { buildTruth } from './truth.mjs';
import { invoiceHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';

const truth = buildTruth('A', 1001);

await renderPdfs([{ html: invoiceHtml(truth), out: 'samples/shipment-a/invoice.pdf' }]);
console.log('Done: samples/shipment-a/invoice.pdf');
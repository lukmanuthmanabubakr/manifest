import { writeFile } from 'node:fs/promises';
import { buildTruth } from './truth.mjs';
import { invoiceHtml, packingListHtml, billOfLadingHtml } from './templates.mjs';
import { renderPdfs } from './render.mjs';

async function buildSet(id, seed) {
  const truth = buildTruth(id, seed);
  const dir = `samples/shipment-${id.toLowerCase()}`;

  await renderPdfs([
    { html: invoiceHtml(truth), out: `${dir}/invoice.pdf` },
    { html: packingListHtml(truth), out: `${dir}/packing-list.pdf` },
    { html: billOfLadingHtml(truth), out: `${dir}/bill-of-lading.pdf` },
  ]);

  await writeFile(`${dir}/truth.json`, JSON.stringify(truth, null, 2));
  await writeFile(`${dir}/answer-key.json`, JSON.stringify({ shipment: id, errors: [] }, null, 2));
  console.log(`Done: shipment ${id}`);
}

await buildSet('A', 1001);
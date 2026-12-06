import { writeFile } from 'node:fs/promises';
import { buildTruth } from './truth.mjs';
import { plantErrors } from './errors.mjs';
import { defaultFormat, shipmentCFormats } from './formats.mjs';
import { invoiceHtml, packingListHtml, billOfLadingHtml } from './templates.mjs';
import { renderPdfs, renderPng } from './render.mjs';
import { toPhoto } from './photo.mjs';
import { packingListEmail } from './email.mjs';
import { buildInjectionDoc } from './injection.mjs';
import { expectedFields } from './expected.mjs';


const plainFormats = {
  invoice: defaultFormat,
  packingList: defaultFormat,
  billOfLading: defaultFormat,
};

async function buildSet(id, seed, { withErrors = false, formats = plainFormats, photos = [], email = false } = {}) {
  const truth = buildTruth(id, seed);
  const { docs, errors } = withErrors
    ? plantErrors(truth)
    : { docs: { invoice: truth, packingList: truth, billOfLading: truth }, errors: [] };
  const dir = `samples/shipment-${id.toLowerCase()}`;

  const pages = {
    'invoice': invoiceHtml(docs.invoice, formats.invoice),
    'packing-list': packingListHtml(docs.packingList, formats.packingList),
    'bill-of-lading': billOfLadingHtml(docs.billOfLading, formats.billOfLading),
  };

  await renderPdfs(Object.entries(pages).map(([name, html]) => ({ html, out: `${dir}/${name}.pdf` })));

  for (const name of photos) {
    const png = await renderPng(pages[name]);
    await writeFile(`${dir}/${name}-photo.jpg`, await toPhoto(png));
  }

  if (email) await writeFile(`${dir}/packing-list-email.txt`, packingListEmail(docs.packingList));

  await writeFile(`${dir}/expected.json`, JSON.stringify(expectedFields(docs), null, 2));
  await writeFile(`${dir}/truth.json`, JSON.stringify(truth, null, 2));
  await writeFile(`${dir}/answer-key.json`, JSON.stringify({ shipment: id, errors }, null, 2));
  console.log(`Done: shipment ${id}`);
}

await buildSet('A', 1001);
await buildSet('B', 1002, { withErrors: true, photos: ['invoice', 'bill-of-lading'], email: true });
await buildSet('C', 1003, { formats: shipmentCFormats });
await buildInjectionDoc();
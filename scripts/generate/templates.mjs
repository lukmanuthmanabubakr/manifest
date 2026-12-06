import { defaultFormat } from './formats.mjs';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Shared page shell so every document type has the same look.
const page = (title, body) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #1a1a1a; }
  h1 { font-size: 22px; letter-spacing: 1px; margin: 0 0 6px; }
  .row { display: flex; justify-content: space-between; gap: 24px; }
  .block { margin-top: 18px; line-height: 1.5; }
  table { width: 100%; border-collapse: collapse; margin-top: 22px; }
  th { background: #eee; text-align: left; padding: 8px; }
  td { padding: 8px; border-bottom: 1px solid #ddd; }
  .num { text-align: right; }
  .total { text-align: right; margin-top: 16px; font-size: 15px; font-weight: bold; }
</style></head><body>${body}</body></html>`;

export function invoiceHtml(t, fmt = defaultFormat, extra = '') {
  const rows = t.lines
    .map(
      (l) => `<tr>
        <td>${esc(l.description)}</td>
        <td class="num">${l.qty}</td>
        <td class="num">${fmt.money(l.unitPrice)}</td>
        <td class="num">${fmt.money(l.amount)}</td>
      </tr>`,
    )
    .join('');

  return page(
    'Commercial Invoice',
    `<div class="row">
      <div>
        <h1>COMMERCIAL INVOICE</h1>
        <div>Invoice No: ${esc(t.invoiceNumber)}<br>Date: ${esc(fmt.date(t.date))}</div>
      </div>
      <div style="text-align:right"><b>${esc(t.seller.name)}</b><br>${esc(t.seller.address)}</div>
    </div>
    <div class="row block">
      <div><b>Consignee</b><br>${esc(t.consignee.name)}<br>${esc(t.consignee.address)}</div>
      <div><b>Shipment</b><br>Port of loading: ${esc(t.portOfLoading)}<br>Port of discharge: ${esc(t.portOfDischarge)}<br>Container: ${esc(t.containerNumber)}<br>Currency: ${esc(t.currency)}</div>
    </div>
    <table>
      <tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr>
      ${rows}
    </table>
    <div class="total">Total: ${esc(t.currency)} ${fmt.money(t.totalAmount)}</div>${extra}`,
  );
}

export function packingListHtml(t, fmt = defaultFormat) {
  const rows = t.lines
    .map(
      (l) => `<tr>
        <td>${esc(l.description)}</td>
        <td class="num">${l.qty}</td>
        <td class="num">${fmt.weight(l.netKg)}</td>
        <td class="num">${fmt.weight(l.grossKg)}</td>
      </tr>`,
    )
    .join('');

  return page(
    'Packing List',
    `<div class="row">
      <div>
        <h1>PACKING LIST</h1>
        <div>Reference: ${esc(t.packingRef)}<br>Date: ${esc(fmt.date(t.date))}</div>
      </div>
      <div style="text-align:right"><b>${esc(t.seller.name)}</b><br>${esc(t.seller.address)}</div>
    </div>
    <div class="row block">
      <div><b>Consignee</b><br>${esc(t.consignee.name)}<br>${esc(t.consignee.address)}</div>
      <div><b>Shipment</b><br>Port of loading: ${esc(t.portOfLoading)}<br>Port of discharge: ${esc(t.portOfDischarge)}<br>Container: ${esc(t.containerNumber)}</div>
    </div>
    <table>
      <tr><th>Description</th><th class="num">Packages</th><th class="num">Net weight</th><th class="num">Gross weight</th></tr>
      ${rows}
    </table>
    <div class="total">
      Total packages: ${t.totalQty}<br>
      Net weight: ${fmt.weight(t.totalNetKg)}<br>
      Gross weight: ${fmt.weight(t.totalGrossKg)}
    </div>`,
  );
}

export function billOfLadingHtml(t, fmt = defaultFormat) {
  const goods = t.lines.map((l) => `<li>${esc(l.description)}: ${l.qty} packages</li>`).join('');

  return page(
    'Bill of Lading',
    `<div class="row">
      <div>
        <h1>BILL OF LADING</h1>
        <div>B/L No: ${esc(t.blNumber)}<br>Date: ${esc(fmt.date(t.date))}</div>
      </div>
      <div style="text-align:right"><b>Container</b><br>${esc(t.containerNumber)}</div>
    </div>
    <div class="row block">
      <div><b>Shipper</b><br>${esc(t.seller.name)}<br>${esc(t.seller.address)}</div>
      <div><b>Consignee</b><br>${esc(t.consignee.name)}<br>${esc(t.consignee.address)}</div>
    </div>
    <div class="row block">
      <div><b>Vessel</b><br>${esc(t.vessel)}</div>
      <div><b>Port of loading</b><br>${esc(t.portOfLoading)}</div>
      <div><b>Port of discharge</b><br>${esc(t.portOfDischarge)}</div>
    </div>
    <div class="block"><b>Description of goods</b><ul>${goods}</ul></div>
    <div class="total">
      Total packages: ${t.totalQty}<br>
      Gross weight: ${fmt.weight(t.totalGrossKg)}
    </div>`,
  );
}
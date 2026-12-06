const round2 = (n) => Math.round(n * 100) / 100;
const str = (n) => String(round2(n));

// What each document prints, in the same cleaned form the extractor saves (weights in kg).
export function expectedFields(docs) {
  const { invoice: inv, packingList: pl, billOfLading: bl } = docs;
  return {
    invoice: {
      fields: {
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.date,
        sellerName: inv.seller.name,
        sellerAddress: inv.seller.address,
        consigneeName: inv.consignee.name,
        consigneeAddress: inv.consignee.address,
        currency: inv.currency,
        containerNumber: inv.containerNumber,
        totalQuantity: null, // the invoice does not print a total quantity
        totalAmount: str(inv.totalAmount),
      },
      lines: inv.lines.map((l) => ({
        description: l.description,
        quantity: String(l.qty),
        unitPrice: str(l.unitPrice),
        amount: str(l.amount),
      })),
    },
    'packing-list': {
      fields: {
        packingRef: pl.packingRef,
        date: pl.date,
        consigneeName: pl.consignee.name,
        containerNumber: pl.containerNumber,
        totalQuantity: String(pl.totalQty),
        totalNetWeight: str(pl.totalNetKg),
        totalGrossWeight: str(pl.totalGrossKg),
      },
      lines: pl.lines.map((l) => ({
        description: l.description,
        quantity: String(l.qty),
        netWeight: str(l.netKg),
        grossWeight: str(l.grossKg),
      })),
    },
    'bill-of-lading': {
      fields: {
        blNumber: bl.blNumber,
        date: bl.date,
        shipperName: bl.seller.name,
        shipperAddress: bl.seller.address,
        consigneeName: bl.consignee.name,
        consigneeAddress: bl.consignee.address,
        portOfLoading: bl.portOfLoading,
        portOfDischarge: bl.portOfDischarge,
        vessel: bl.vessel,
        containerNumber: bl.containerNumber,
        totalQuantity: String(bl.totalQty),
        grossWeight: str(bl.totalGrossKg),
      },
      lines: bl.lines.map((l) => ({
        description: l.description,
        quantity: String(l.qty),
        grossWeight: null, // the bill of lading does not print per line weights
      })),
    },
  };
}
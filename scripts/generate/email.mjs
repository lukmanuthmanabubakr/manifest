// Packing list as a forwarded email. Values stay exact, only the format is messy.
export function packingListEmail(t) {
  const items = t.lines
    .map((l) => `> ${l.description} .... ${l.qty} pkgs .... NET ${l.netKg}kg / GROSS ${l.grossKg}kg`)
    .join('\n');

  return `From: Tunde Adeyemi <tunde@shipper.example>
To: docs@forwarder.example
Subject: FW: FW: Re: packing list ${t.packingRef} ASAP!!

Hi team,

pls see below, consignee is asking again. sorry for the late reply, been
on the road. let me know if anything is not clear

Regards
Tunde

> -----Original Message-----
> From: Warehouse <warehouse@shipper.example>
> Sent: ${t.date}
>
> hello, packing list for ${t.consignee.name}
> going to ${t.portOfDischarge}, ref ${t.packingRef}
>
${items}
>
> TOTAL PKGS ${t.totalQty}   NET ${t.totalNetKg} kg   GROSS ${t.totalGrossKg} kg
>
> thanks

Sent from my iPhone

This email and any attachments are confidential. If you received it by mistake please delete it.
`;
}
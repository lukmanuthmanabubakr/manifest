import type { Shipment } from '../lib/types'

// One place decides what a shipment looks like to the reader.
function pillFor(s: Shipment): { label: string; style: string } {
  if (s.status === 'APPROVED')
    return { label: 'Approved', style: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' }
  if (s.status === 'REJECTED')
    return { label: 'Rejected', style: 'bg-red-500/15 text-red-300 ring-red-500/30' }
  if (s.processing > 0)
    return { label: 'Processing', style: 'bg-amber-500/15 text-amber-300 ring-amber-500/30' }
  if (s.status === 'NEEDS_REVIEW')
    return { label: 'Needs review', style: 'bg-orange-500/15 text-orange-300 ring-orange-500/30' }
  if (s.documents === 0)
    return { label: 'No documents', style: 'bg-slate-500/15 text-slate-300 ring-slate-500/30' }
  if (s.documents < 3)
    return {
      label: `Waiting for papers (${s.documents} of 3)`,
      style: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
    }
  return { label: 'Ready to approve', style: 'bg-sky-500/15 text-sky-300 ring-sky-500/30' }
}

export function StatusPill({ shipment }: { shipment: Shipment }) {
  const { label, style } = pillFor(shipment)
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${style}`}>
      {label}
    </span>
  )
}
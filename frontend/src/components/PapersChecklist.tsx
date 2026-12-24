type Doc = { type: string; status: string }

const BUSY = ['UPLOADED', 'QUEUED', 'PROCESSING']

const REQUIRED = [
  { type: 'COMMERCIAL_INVOICE', name: 'Commercial invoice', about: 'What was sold, and for how much' },
  { type: 'PACKING_LIST', name: 'Packing list', about: 'What is in the boxes, and how much it weighs' },
  { type: 'BILL_OF_LADING', name: 'Bill of lading', about: "The carrier's receipt for the goods" },
]

export const isComplete = (docs: Doc[]) =>
  REQUIRED.every((r) => docs.some((d) => d.type === r.type))

function stateOf(docs: Doc[]) {
  if (docs.length === 0) return { mark: '○', text: 'Missing, please add it', style: 'text-slate-400' }
  if (docs.some((d) => BUSY.includes(d.status))) return { mark: '…', text: 'Being read', style: 'text-amber-300' }
  if (docs.some((d) => d.status === 'FAILED' || d.status === 'NEEDS_REVIEW'))
    return { mark: '!', text: 'Needs your attention', style: 'text-red-300' }
  if (docs.length > 1)
    return { mark: '!', text: `${docs.length} uploaded, check for repeats`, style: 'text-amber-300' }
  return { mark: '✓', text: 'Read', style: 'text-emerald-300' }
}

export function PapersChecklist({ documents }: { documents: Doc[] }) {
  return (
    <div className="mt-6 rounded-lg border border-slate-800 p-4">
      <p className="text-sm text-slate-400">
        To check a shipment, Manifest compares three papers that should all tell the same story.
      </p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {REQUIRED.map((r) => {
          const s = stateOf(documents.filter((d) => d.type === r.type))
          return (
            <li key={r.type} className="rounded-lg bg-slate-900 p-3">
              <p className="font-medium">{r.name}</p>
              <p className="text-xs text-slate-500">{r.about}</p>
              <p className={`mt-2 text-sm ${s.style}`}>
                {s.mark} {s.text}
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
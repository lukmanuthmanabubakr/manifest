import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { label } from '../lib/format'

type Entry = {
  at: string
  actor: string
  action: string
  entity: string
  before: unknown
  after: unknown
  reason: string | null
  details: Record<string, unknown> | null
}

const STATUS: Record<string, string> = {
  UPLOADED: 'uploaded',
  QUEUED: 'waiting to be read',
  PROCESSING: 'being read',
  EXTRACTED: 'read',
  FAILED: 'failed',
  NEEDS_REVIEW: 'needs a look',
}

function pretty(text: string) {
  const spaced = text.replace(/_/g, ' ').toLowerCase()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

const str = (v: unknown) => (typeof v === 'string' ? v : null)

function statusOf(v: unknown) {
  const s = v && typeof v === 'object' ? (v as { status?: unknown }).status : undefined
  return typeof s === 'string' ? (STATUS[s] ?? s.toLowerCase()) : null
}

function describe(e: Entry) {
  const d = e.details ?? {}
  switch (e.action) {
    case 'DOCUMENT_CREATED': {
      const name = str((e.after as { filename?: unknown } | null)?.filename)
      return name ? `Uploaded ${name}` : 'Uploaded a paper'
    }
    case 'STATUS_CHANGED': {
      const from = statusOf(e.before)
      const to = statusOf(e.after)
      const subject = e.entity === 'Document' ? 'A paper' : 'The shipment'
      return from && to ? `${subject} went from ${from} to ${to}` : `${subject} changed status`
    }
    case 'RULES_RUN':
      return 'Checked the three papers against each other'
    case 'FIELD_EDITED': {
      const field = str(d.name)
      const from = str(e.before)
      const to = str(e.after)
      const what = field ? label(field).toLowerCase() : 'a value'
      return from && to ? `Changed ${what} from ${from} to ${to}` : `Changed ${what}`
    }
    case 'DISCREPANCY_DISMISSED': {
      const type = str(d.type)
      return type
        ? `Dismissed the ${pretty(type).toLowerCase()} warning as a false alarm`
        : 'Dismissed a warning as a false alarm'
    }
    default:
      return pretty(e.action)
  }
}

function who(actor: string) {
  if (actor === 'system:api') return 'Manifest'
  if (actor === 'system:worker') return 'Manifest (reading papers)'
  if (actor === 'system:rules') return 'Manifest (checking)'
  if (actor === 'test:script') return 'Test script'
  if (actor.startsWith('reviewer:')) {
    const name = actor.slice('reviewer:'.length)
    return name === 'anonymous' ? 'A reviewer with no name saved' : name
  }
  return actor
}

const isPerson = (actor: string) => actor.startsWith('reviewer:') || actor.startsWith('user:')

function when(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AuditDrawer({ shipmentId }: { shipmentId: string }) {
  const [open, setOpen] = useState(false)
  const [everything, setEverything] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['shipment', shipmentId, 'audit'],
    queryFn: () => api<Entry[]>(`/shipments/${shipmentId}/audit`),
    enabled: open,
  })

  const entries = (data ? [...data].reverse() : []).filter(
    (e) => everything || isPerson(e.actor),
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
      >
        Audit trail
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setOpen(false)}>
          <aside
            className="h-full w-full max-w-md overflow-y-auto bg-slate-950 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Audit trail</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-sm text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Who did what to this shipment, and why. Newest first.
            </p>

            <label className="mt-3 flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={everything}
                onChange={(e) => setEverything(e.target.checked)}
              />
              Show automatic steps
            </label>

            {isLoading && <p className="mt-4 text-sm text-slate-400">Loading...</p>}
            {error && <p className="mt-4 text-sm text-red-400">{error.message}</p>}
            {!isLoading && entries.length === 0 && (
              <p className="mt-4 text-sm text-slate-500">
                No decisions by people yet. Switch on automatic steps to see what Manifest did.
              </p>
            )}

            <ul className="mt-4 space-y-3">
              {entries.map((e, i) => (
                <li key={i} className="rounded-lg border border-slate-800 p-3">
                  <p className="text-sm text-white">{describe(e)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {when(e.at)} by {who(e.actor)}
                  </p>
                  {e.reason && <p className="mt-2 text-sm text-slate-300">Reason: {e.reason}</p>}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </>
  )
}
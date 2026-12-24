import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

type Entry = {
  at: string
  actor: string
  action: string
  reason: string | null
}

function pretty(action: string) {
  const text = action.replace(/_/g, ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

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

  const { data, isLoading, error } = useQuery({
    queryKey: ['shipment', shipmentId, 'audit'],
    queryFn: () => api<Entry[]>(`/shipments/${shipmentId}/audit`),
    enabled: open,
  })

  const entries = data ? [...data].reverse() : []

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
              Everything that happened to this shipment, newest first.
            </p>

            {isLoading && <p className="mt-4 text-sm text-slate-400">Loading...</p>}
            {error && <p className="mt-4 text-sm text-red-400">{error.message}</p>}

            <ul className="mt-4 space-y-3">
              {entries.map((e, i) => (
                <li key={i} className="rounded-lg border border-slate-800 p-3">
                  <p className="text-sm text-white">{pretty(e.action)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {when(e.at)} by {e.actor}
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
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Shipment } from '../lib/types'

const TYPES = [
  { value: 'COMMERCIAL_INVOICE', label: 'Commercial invoice' },
  { value: 'PACKING_LIST', label: 'Packing list' },
  { value: 'BILL_OF_LADING', label: 'Bill of lading' },
]

const select =
  'rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-sm focus:border-sky-500 focus:outline-none disabled:opacity-50'

type Props = { documentId: string; type: string; shipmentId: string; status: string }

export function DocumentControls({ documentId, type, shipmentId, status }: Props) {
  const qc = useQueryClient()
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)
  const { data: shipments } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => api<Shipment[]>('/shipments'),
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['shipment'] })
    qc.invalidateQueries({ queryKey: ['shipments'] })
  }

  const changeType = useMutation({
    mutationFn: (t: string) =>
      api(`/documents/${documentId}/type`, { method: 'PATCH', body: JSON.stringify({ type: t }) }),
    onSuccess: () => {
      setMessage({ text: 'Type updated. Reading the document again...', bad: false })
      refresh()
    },
    onError: (e) => setMessage({ text: e.message, bad: true }),
  })

  const move = useMutation({
    mutationFn: (target: string) =>
      api(`/documents/${documentId}/shipment`, {
        method: 'PATCH',
        body: JSON.stringify({ shipmentId: target }),
      }),
    onSuccess: () => {
      setMessage({ text: 'Document moved.', bad: false })
      refresh()
    },
    onError: (e) => setMessage({ text: e.message, bad: true }),
  })

  const retry = useMutation({
    mutationFn: () =>
      api(`/documents/${documentId}/retry`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Retried from the dashboard' }),
      }),
    onSuccess: () => {
      setMessage({ text: 'Reading the document again...', bad: false })
      refresh()
    },
    onError: (e) => setMessage({ text: e.message, bad: true }),
  })

  const others = (shipments ?? []).filter((s) => s.id !== shipmentId)
  const busy = changeType.isPending || move.isPending || retry.isPending

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      <label className="flex items-center gap-2 text-slate-400">
        This is a
        <select
          className={select}
          disabled={busy}
          value={type}
          onChange={(e) => changeType.mutate(e.target.value)}
        >
          {type === 'UNKNOWN' && (
            <option value="UNKNOWN" disabled>
              Not sure yet
            </option>
          )}
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <select
        className={select}
        disabled={busy || others.length === 0}
        value=""
        onChange={(e) => e.target.value && move.mutate(e.target.value)}
      >
        <option value="">Move to another shipment...</option>
        {others.map((s) => (
          <option key={s.id} value={s.id}>
            {s.reference ?? 'No reference'}
          </option>
        ))}
      </select>

      {status === 'FAILED' && (
        <span className="flex items-center gap-3 text-red-300">
          Reading this document failed.
          <button
            type="button"
            disabled={busy}
            onClick={() => retry.mutate()}
            className="rounded-lg bg-red-500/20 px-3 py-1.5 text-red-200 hover:bg-red-500/30 disabled:opacity-50"
          >
            Retry extraction
          </button>
        </span>
      )}
      {status === 'NEEDS_REVIEW' && (
        <span className="text-amber-300">
          Manifest could not tell what this is. Pick the right type to read it.
        </span>
      )}

      {message && (
        <span className={message.bad ? 'text-red-400' : 'text-emerald-300'}>{message.text}</span>
      )}
    </div>
  )
}
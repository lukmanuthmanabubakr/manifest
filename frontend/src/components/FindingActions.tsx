import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getReviewer } from './ReviewerName'

export function FindingActions({ findingId }: { findingId: string }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const dismiss = useMutation({
    mutationFn: () =>
      api(`/discrepancies/${findingId}/dismiss`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      }),
    onSuccess: () => {
      setOpen(false)
      setReason('')
      qc.invalidateQueries({ queryKey: ['shipment'] })
      qc.invalidateQueries({ queryKey: ['shipments'] })
    },
    onError: (e) => setError(e.message),
  })

  function start() {
    if (!getReviewer()) {
      setError('Please save your name at the top of the page first.')
      return
    }
    setError(null)
    setOpen(true)
  }

  if (!open) {
    return (
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={start}
          className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
        >
          Dismiss as a false alarm
        </button>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>
    )
  }

  return (
    <div className="mt-3 rounded-lg bg-slate-900 p-3">
      <p className="text-sm text-slate-300">
        Why is this a false alarm? Your reason is saved in the audit trail.
      </p>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
        placeholder="For example: both spellings are on file for this customer"
        className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={reason.trim().length < 3 || dismiss.isPending}
          onClick={() => dismiss.mutate()}
          className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-sm text-sky-200 hover:bg-sky-500/30 disabled:opacity-40"
        >
          {dismiss.isPending ? 'Saving...' : 'Confirm dismissal'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            setError(null)
          }}
          className="rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:text-white"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
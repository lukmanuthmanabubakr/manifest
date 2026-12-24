import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'
import { getReviewer } from './ReviewerName'

type Props = { shipmentId: string; status: string; ready: boolean }

export function ApproveBar({ shipmentId, status, ready }: Props) {
  const qc = useQueryClient()
  const [blocked, setBlocked] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const approve = useMutation({
    mutationFn: (overrideReason?: string) =>
      api(`/shipments/${shipmentId}/approve`, {
        method: 'POST',
        body: JSON.stringify(overrideReason ? { overrideReason } : {}),
      }),
    onSuccess: () => {
      setBlocked(false)
      setError(null)
      qc.invalidateQueries({ queryKey: ['shipment'] })
      qc.invalidateQueries({ queryKey: ['shipments'] })
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === 'CRITICAL_OPEN') {
        setBlocked(true)
        setError(null)
      } else {
        setError(e.message)
      }
    },
  })

  function start(overrideReason?: string) {
    if (!getReviewer()) {
      setError('Please save your name at the top of the page first.')
      return
    }
    setError(null)
    approve.mutate(overrideReason)
  }

  if (status === 'APPROVED') {
    return (
      <div className="mt-6 rounded-lg bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
        This shipment is approved. Its data is now locked.
      </div>
    )
  }

  return (
    <div className="mt-6 rounded-lg border border-slate-800 p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!ready || approve.isPending}
          onClick={() => start()}
          className="rounded-lg bg-emerald-500/20 px-4 py-2 text-sm text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
        >
          {approve.isPending ? 'Approving...' : 'Approve shipment'}
        </button>
        {!ready && (
          <span className="text-xs text-slate-500">
            Available once all three papers are read and checked.
          </span>
        )}
      </div>

      {blocked && (
        <div className="mt-3 rounded-lg bg-red-500/10 p-3">
          <p className="text-sm text-red-200">
            Approval is blocked. There are serious problems still open. Fix the paper that is
            wrong, or dismiss a finding with a reason if it is a false alarm.
          </p>
          <p className="mt-2 text-sm text-slate-300">
            If you are sure the shipment should go ahead anyway, write why. Your name and reason
            are saved in the audit trail.
          </p>
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for approving anyway"
            className="mt-2 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={reason.trim().length < 3 || approve.isPending}
            onClick={() => start(reason.trim())}
            className="mt-2 rounded-lg bg-red-500/20 px-3 py-1.5 text-sm text-red-200 hover:bg-red-500/30 disabled:opacity-40"
          >
            Approve anyway
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  )
}
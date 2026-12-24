import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { getReviewer } from './ReviewerName'

type Props = { fieldId: string; value: string | null }

export function FieldEditor({ fieldId, value }: Props) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(value ?? '')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () =>
      api(`/fields/${fieldId}`, {
        method: 'PATCH',
        body: JSON.stringify({ value: text.trim(), reason: reason.trim() }),
      }),
    onSuccess: () => {
      setOpen(false)
      setReason('')
      setError(null)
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
    setText(value ?? '')
    setError(null)
    setOpen(true)
  }

  if (!open) {
    return (
      <>
        <button
          type="button"
          onClick={start}
          className="ml-3 text-xs text-sky-300 hover:underline"
        >
          Edit
        </button>
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      </>
    )
  }

  return (
    <div className="mt-2 rounded-lg bg-slate-900 p-3 text-left">
      <label className="text-xs text-slate-400">Correct value</label>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
      />
      <label className="mt-2 block text-xs text-slate-400">
        Why are you changing it? This is saved in the audit trail.
      </label>
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="For example: the paper clearly says 9347.5 kg"
        className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={!text.trim() || reason.trim().length < 3 || save.isPending}
          onClick={() => save.mutate()}
          className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-sm text-sky-200 hover:bg-sky-500/30 disabled:opacity-40"
        >
          {save.isPending ? 'Saving...' : 'Save change'}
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
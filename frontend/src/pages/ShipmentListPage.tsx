import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Shipment } from '../lib/types'
import { StatusPill } from '../components/StatusPill'
import { UploadZone } from '../components/UploadZone'

type Bucket = 'processing' | 'review' | 'waiting' | 'ready' | 'approved' | 'rejected'
type Filter = 'all' | Bucket

// Same order of rules as the status pill, so the two always agree.
function bucketOf(s: Shipment): Bucket {
  if (s.status === 'APPROVED') return 'approved'
  if (s.status === 'REJECTED') return 'rejected'
  if (s.processing > 0) return 'processing'
  if (s.status === 'NEEDS_REVIEW') return 'review'
  if (s.documents < 3) return 'waiting'
  return 'ready'
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'processing', label: 'Processing' },
  { key: 'review', label: 'Needs review' },
  { key: 'waiting', label: 'Waiting for papers' },
  { key: 'ready', label: 'Ready to approve' },
  { key: 'approved', label: 'Approved' },
]

export default function ShipmentListPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const { data, isPending, error } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => api<Shipment[]>('/shipments'),
    refetchInterval: 5000, // keeps statuses fresh while documents are read
  })

  const all = data ?? []
  const term = q.trim().toLowerCase()
  const shown = all.filter(
    (s) =>
      (filter === 'all' || bucketOf(s) === filter) &&
      (!term ||
        (s.reference ?? '').toLowerCase().includes(term) ||
        (s.containerNumber ?? '').toLowerCase().includes(term)),
  )
  const count = (k: Filter) => (k === 'all' ? all.length : all.filter((s) => bucketOf(s) === k).length)

  return (
    <div>
      <h1 className="text-3xl font-semibold">Manifest</h1>
      <p className="mt-1 text-slate-400">Freight documents, checked and ready for review.</p>

      <UploadZone />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by reference or container number"
          className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm placeholder:text-slate-500 focus:border-sky-500 focus:outline-none sm:w-80"
        />
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1 text-sm transition-colors duration-200 ${filter === f.key
                ? 'bg-sky-500/20 text-sky-200'
                : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
            >
              {f.label} <span className="text-xs opacity-60">{count(f.key)}</span>
            </button>
          ))}
        </div>
      </div>

      {isPending && <p className="mt-6 text-slate-400">Loading...</p>}
      {error && <p className="mt-6 text-red-400">{error.message}</p>}
      {!isPending && !error && all.length === 0 && (
        <p className="mt-6 text-slate-400">No shipments yet. Drop some documents above to begin.</p>
      )}
      {!isPending && !error && all.length > 0 && shown.length === 0 && (
        <p className="mt-6 text-slate-400">Nothing matches. Try a different search or filter.</p>
      )}

      {shown.length > 0 && (
        <ul className="mt-6 divide-y divide-slate-800 rounded-lg border border-slate-800">
          {shown.map((s) => (
            <li key={s.id} className="flex items-center gap-4 p-4">
              <div className="w-44">
                <Link to={`/shipments/${s.id}`} className="font-medium hover:underline">
                  {s.reference ?? 'No reference'}
                </Link>
                {s.containerNumber && (
                  <p className="font-mono text-xs text-slate-500">{s.containerNumber}</p>
                )}
              </div>
              <StatusPill shipment={s} />
              <span className="ml-auto text-sm text-slate-400">{s.documents} documents</span>
              <span
                className={`w-28 text-right text-sm ${s.openFindings > 0 ? 'text-orange-300' : 'text-slate-500'}`}
              >
                {s.openFindings} {s.openFindings === 1 ? 'finding' : 'findings'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
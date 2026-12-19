import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Shipment, ShipmentDetail } from '../lib/types'
import { StatusPill } from '../components/StatusPill'

const BUSY = ['UPLOADED', 'QUEUED', 'PROCESSING']
const nice = (s: string) =>
  s.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

export default function ShipmentPage() {
  const { id } = useParams()
  const [picked, setPicked] = useState<string | null>(null)
  const { data, isPending, error } = useQuery({
    queryKey: ['shipment', id],
    queryFn: () => api<ShipmentDetail>(`/shipments/${id}`),
    refetchInterval: 5000,
  })

  if (error) return <p className="text-red-400">{error.message}</p>
  if (isPending || !data) return <p className="text-slate-400">Loading...</p>

  const open = data.discrepancies.filter((d) => d.status === 'OPEN')
  // The pill reads the same counts the list uses.
  const summary: Shipment = {
    id: data.id,
    reference: data.reference,
    status: data.status,
    createdAt: data.createdAt,
    documents: data.documents.length,
    processing: data.documents.filter((d) => BUSY.includes(d.status)).length,
    openFindings: open.length,
  }
  const doc = data.documents.find((d) => d.id === picked) ?? data.documents[0]

  return (
    <div>
      <Link to="/" className="text-sm text-slate-400 hover:text-white">
        Back to shipments
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <h1 className="text-3xl font-semibold">{data.reference ?? 'No reference'}</h1>
        <StatusPill shipment={summary} />
      </div>

      <h2 className="mt-8 text-lg font-medium">Findings ({open.length} open)</h2>
      {data.discrepancies.length === 0 && (
        <p className="mt-2 text-slate-400">The three papers agree. Nothing to review.</p>
      )}
      <ul className="mt-3 space-y-2">
        {data.discrepancies.map((f) => (
          <li key={f.id} className="rounded-lg border border-slate-800 p-3">
            <div className="flex items-center gap-3">
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${
                  f.severity === 'HIGH' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {nice(f.severity)}
              </span>
              <span className="font-medium">{nice(f.type)}</span>
              {f.status !== 'OPEN' && (
                <span className="ml-auto text-xs text-slate-500">{nice(f.status)}</span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Expected {f.expected ?? 'n/a'}, found {f.found ?? 'n/a'}
            </p>
            {f.explanation && <p className="mt-1 text-sm text-slate-400">{f.explanation}</p>}
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-lg font-medium">What the AI read</h2>
      <div className="mt-3 flex gap-2">
        {data.documents.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setPicked(d.id)}
            className={`rounded-full px-3 py-1 text-sm ${
              d.id === doc?.id ? 'bg-sky-500/20 text-sky-200' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {nice(d.type)}
          </button>
        ))}
      </div>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {doc?.fields.map((f) => (
            <tr key={f.id} className="border-b border-slate-800">
              <td className="w-56 py-1.5 text-slate-400">{f.name}</td>
              <td className="py-1.5">{f.value ?? <em className="text-slate-500">not found</em>}</td>
              <td
                className={`w-16 py-1.5 text-right ${
                  f.confidence !== null && f.confidence < 0.7 ? 'text-amber-300' : 'text-slate-500'
                }`}
              >
                {f.confidence !== null ? `${Math.round(f.confidence * 100)}%` : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
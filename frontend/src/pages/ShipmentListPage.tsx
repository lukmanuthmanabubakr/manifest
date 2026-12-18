import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { Shipment } from '../lib/types'
import { StatusPill } from '../components/StatusPill'
import { UploadZone } from '../components/UploadZone'

export default function ShipmentListPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => api<Shipment[]>('/shipments'),
    refetchInterval: 5000, // keeps statuses fresh while documents are read
  })

  return (
    <div>
      <h1 className="text-3xl font-semibold">Manifest</h1>
      <p className="mt-1 text-slate-400">Freight documents, checked and ready for review.</p>

      <UploadZone />

      {isPending && <p className="mt-6 text-slate-400">Loading...</p>}
      {error && <p className="mt-6 text-red-400">{error.message}</p>}

      <ul className="mt-6 divide-y divide-slate-800 rounded-lg border border-slate-800">
        {data?.map((s) => (
          <li key={s.id} className="flex items-center gap-4 p-4">
            <Link to={`/shipments/${s.id}`} className="w-40 font-medium hover:underline">
              {s.reference ?? 'No reference'}
            </Link>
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
    </div>
  )
}
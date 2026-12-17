import { useQuery } from '@tanstack/react-query'
import { api } from './lib/api'

type Shipment = {
  id: string
  reference: string | null
  status: string
  documents: number
  openFindings: number
}

export default function App() {
  const { data, isPending, error } = useQuery({
    queryKey: ['shipments'],
    queryFn: () => api<Shipment[]>('/shipments'),
  })

  return (
    <div className="min-h-screen bg-slate-950 p-10 text-white">
      <h1 className="text-3xl font-semibold">Manifest</h1>
      {isPending && <p className="mt-4 text-slate-400">Loading...</p>}
      {error && <p className="mt-4 text-red-400">{error.message}</p>}
      <ul className="mt-6 space-y-2">
        {data?.map((s) => (
          <li key={s.id} className="rounded bg-slate-900 p-3">
            {s.reference ?? 'No reference'} | {s.status} | {s.documents} docs |{' '}
            {s.openFindings} open findings
          </li>
        ))}
      </ul>
    </div>
  )
}
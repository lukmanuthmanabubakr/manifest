import { Link, useParams } from 'react-router-dom'

export default function ShipmentPage() {
  const { id } = useParams()
  return (
    <div>
      <Link to="/" className="text-sm text-slate-400 hover:text-white">
        Back to shipments
      </Link>
      <h1 className="mt-4 text-3xl font-semibold">Shipment</h1>
      <p className="mt-1 text-slate-400">{id}</p>
    </div>
  )
}
import { Route, Routes } from 'react-router-dom'
import ShipmentListPage from './pages/ShipmentListPage'
import ShipmentPage from './pages/ShipmentPage'

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 p-10 text-white">
      <Routes>
        <Route path="/" element={<ShipmentListPage />} />
        <Route path="/shipments/:id" element={<ShipmentPage />} />
      </Routes>
    </div>
  )
}
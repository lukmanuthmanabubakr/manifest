import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import type { Shipment, ShipmentDetail } from '../lib/types'
import { StatusPill } from '../components/StatusPill'
import { DocumentViewer } from '../components/DocumentViewer'
import { FieldsPanel } from '../components/FieldsPanel'
import { DocumentControls } from '../components/DocumentControls'
import { UploadZone } from '../components/UploadZone'
import { PapersChecklist, isComplete } from '../components/PapersChecklist'
import { ReviewerName } from '../components/ReviewerName'
import { FindingActions } from '../components/FindingActions'
import { ApproveBar } from '../components/ApproveBar'
import { AuditDrawer } from '../components/AuditDrawer'
import { tidy } from '../lib/format'

const BUSY = ['UPLOADED', 'QUEUED', 'PROCESSING']
const nice = (s: string) =>
  s.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

export default function ShipmentPage() {
  const { id } = useParams()
  const [picked, setPicked] = useState<string | null>(null)
  const [focusId, setFocusId] = useState<string | null>(null)
  const { data, isPending, error } = useQuery({
    queryKey: ['shipment', id],
    queryFn: () => api<ShipmentDetail>(`/shipments/${id}`),
    refetchInterval: 5000,
  })

  if (error) return <p className="text-red-400">{error.message}</p>
  if (isPending || !data) return <p className="text-slate-400">Loading...</p>

  const open = data.discrepancies.filter((d) => d.status === 'OPEN')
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
  const currency = doc?.fields.find((f) => f.name === 'currency')?.value ?? undefined
  const complete = isComplete(data.documents)
  const checked = complete && !!data.checkedAt

  // Switch to the right paper, then light up the field for a few seconds.
  const showField = (fieldId: string, documentId: string) => {
    setPicked(documentId)
    setFocusId(fieldId)
    setTimeout(() => setFocusId(null), 3500)
  }

  return (
    <div>
      <Link to="/" className="text-sm text-slate-400 hover:text-white">
        ← All shipments
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <h1 className="text-3xl font-semibold">{data.reference ?? 'No reference'}</h1>
        <StatusPill shipment={summary} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <ReviewerName />
        <AuditDrawer shipmentId={data.id} />
      </div>

      <PapersChecklist documents={data.documents} />

      <h2 className="mt-8 text-lg font-medium">
        {open.length === 0
          ? checked ? 'All clear' : complete ? 'Checking now...' : 'Not checked yet'
          : `${open.length} ${open.length === 1 ? 'thing' : 'things'} to check`}
      </h2>
      {checked && data.checkedAt && (
        <p className="mt-1 text-sm text-slate-500">
          Last checked{' '}
          {new Date(data.checkedAt).toLocaleString('en-GB', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </p>
      )}
      {!complete && (
        <p className="mt-2 text-slate-400">
          Manifest compares the papers once all three are in and read.
        </p>
      )}
      {data.discrepancies.length === 0 && checked && (
        <p className="mt-2 text-slate-400">The three papers agree. Nothing to review.</p>
      )}
      <ul className="mt-3 space-y-2">
        {data.discrepancies.map((f) => (
          <li
            key={f.id}
            className={`rounded-lg border border-l-4 border-slate-800 p-3 ${f.severity === 'HIGH' ? 'border-l-red-500' : 'border-l-amber-500'
              } ${f.status !== 'OPEN' ? 'opacity-50' : ''}`}
          >
            <div className="flex items-center gap-3">
              <span className="font-medium">{nice(f.type)}</span>
              <span className="text-xs text-slate-500">{nice(f.severity)} priority</span>
              {f.status !== 'OPEN' && (
                <span className="ml-auto text-xs text-slate-500">{f.status === 'REJECTED' ? 'Dismissed' : nice(f.status)}</span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-300">
              Expected {tidy(f.type, f.expected, currency)}, found {tidy(f.type, f.found, currency)}
            </p>
            {f.explanation && <p className="mt-1 text-sm text-slate-400">{f.explanation}</p>}
            {f.status === 'OPEN' && f.fields.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {f.fields
                  .filter((fl, i, all) => all.findIndex((x) => x.documentId === fl.documentId) === i)
                  .map((fl) => {
                    const d = data.documents.find((x) => x.id === fl.documentId)
                    return (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() => showField(fl.id, fl.documentId)}
                        className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-slate-200 hover:bg-slate-700"
                      >
                        Show me in the {d ? nice(d.type).toLowerCase() : 'document'}
                      </button>
                    )
                  })}
              </div>
            )}
            {f.status === 'OPEN' && data.status !== 'APPROVED' && <FindingActions findingId={f.id} />}
          </li>
        ))}
      </ul>

      <ApproveBar shipmentId={data.id} status={data.status} ready={Boolean(checked)} />

      {data.status !== 'APPROVED' && (
        <>
          <h2 className="mt-10 text-lg font-medium">Add more papers</h2>
          <UploadZone shipmentId={data.id} />
        </>
      )}

      <h2 className="mt-10 text-lg font-medium">The papers</h2>
      <p className="mt-1 text-sm text-slate-400">
        The original on the left, what Manifest read on the right.
      </p>
      <div className="mt-4 inline-flex rounded-xl bg-slate-900 p-1">
        {data.documents.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setPicked(d.id)}
            className={`rounded-lg px-4 py-1.5 text-sm transition-colors duration-200 ${d.id === doc?.id
              ? 'bg-slate-700 text-white shadow'
              : 'text-slate-400 hover:text-white'
              }`}
          >
            {nice(d.type)}
          </button>
        ))}
      </div>

      {doc && data.status !== 'APPROVED' && (
        <DocumentControls
          key={doc.id}
          documentId={doc.id}
          type={doc.type}
          status={doc.status}
          shipmentId={data.id}
        />
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div className="relative h-[75vh]">
          {data.documents.map((d) => (
            <div
              key={d.id}
              className={`absolute inset-0 transition-opacity duration-200 ${d.id === doc?.id ? 'z-10 opacity-100' : 'pointer-events-none opacity-0'
                }`}
            >
              <DocumentViewer
                id={d.id}
                highlight={
                  d.id === doc?.id ? (doc?.fields.find((f) => f.id === focusId)?.value ?? null) : null
                }
              />
            </div>
          ))}
        </div>
        <div>
          {doc && <FieldsPanel
            locked={data.status === 'APPROVED'} key={doc.id} fields={doc.fields} currency={currency} focusId={focusId} />}
        </div>
      </div>
    </div>
  )
}
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

type Item = {
  key: string
  name: string
  state: 'uploading' | 'done' | 'duplicate' | 'failed'
  message?: string
}

const LABEL = {
  uploading: { text: 'Uploading...', style: 'text-amber-300' },
  done: { text: 'Uploaded, now being read', style: 'text-emerald-300' },
  duplicate: { text: 'Already uploaded before', style: 'text-sky-300' },
  failed: { text: 'Failed', style: 'text-red-300' },
}

export function UploadZone({ shipmentId }: { shipmentId?: string }) {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [reference, setReference] = useState('')
  const [created, setCreated] = useState<{ id: string; reference: string } | null>(null)

  const patch = (key: string, change: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...change } : i)))

  async function send(file: File, key: string, shipmentId: string) {
    const form = new FormData()
    form.append('file', file)
    form.append('shipmentId', shipmentId)
    try {
      const res = await api<{ duplicate?: boolean }>('/documents', {
        method: 'POST',
        body: form,
      })
      patch(key, { state: res.duplicate ? 'duplicate' : 'done' })
    } catch (err) {
      patch(key, {
        state: 'failed',
        message: err instanceof Error ? err.message : 'Upload failed',
      })
    }
    queryClient.invalidateQueries({ queryKey: ['shipments'] })
  }

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    // Copy the files before any waiting, the input is cleared right after the drop.
    const picked = Array.from(files).map((file) => ({
      file,
      key: `${file.name}-${crypto.randomUUID()}`,
    }))
    setItems((list) => [
      ...picked.map(({ file, key }) => ({
        key,
        name: file.name,
        state: 'uploading' as const,
      })),
      ...list,
    ])

    // On a shipment page the papers go into that shipment.
    if (shipmentId) {
      picked.forEach(({ file, key }) => void send(file, key, shipmentId))
      return
    }

    // One drop is one shipment.
    const ref =
      reference.trim() || `SHP-${Date.now().toString(36).toUpperCase().slice(-5)}`
    try {
      const shipment = await api<{ id: string }>('/shipments', {
        method: 'POST',
        body: JSON.stringify({ reference: ref }),
      })
      setCreated({ id: shipment.id, reference: ref })
      setReference('')
      queryClient.invalidateQueries({ queryKey: ['shipments'] })
      picked.forEach(({ file, key }) => void send(file, key, shipment.id))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not create the shipment'
      picked.forEach(({ key }) => patch(key, { state: 'failed', message }))
    }
  }

  return (
    <div className="mt-6">
      <input
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Shipment reference (optional), for example ACME-1042"
        hidden={!!shipmentId}
        className="mb-3 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm placeholder:text-slate-500 focus:border-sky-500 focus:outline-none sm:w-96"
      />
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          void addFiles(e.dataTransfer.files)
        }}
        className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition ${over ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 hover:border-slate-500'
          }`}
      >
        <p className="font-medium">Drop the papers for one shipment here</p>
        <p className="mt-1 text-sm text-slate-400">
          Invoice, packing list and bill of lading. Or click to choose files (PDF or image).
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => {
            void addFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {items.length > 0 && (
        <ul className="mt-3 space-y-1">
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-3 text-sm">
              <span className="truncate">{i.name}</span>
              <span className={`ml-auto shrink-0 ${LABEL[i.state].style}`}>
                {i.state === 'failed' ? i.message : LABEL[i.state].text}
              </span>
            </li>
          ))}
        </ul>
      )}

      {created && (
        <p className="mt-3 text-sm">
          <Link to={`/shipments/${created.id}`} className="text-sky-300 hover:underline">
            Open {created.reference}
          </Link>{' '}
          <span className="text-slate-400">to watch it being read.</span>
        </p>
      )}
    </div>
  )
}
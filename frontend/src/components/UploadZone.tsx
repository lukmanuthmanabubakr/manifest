import { useRef, useState } from 'react'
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

export function UploadZone() {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [items, setItems] = useState<Item[]>([])

  const patch = (key: string, change: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...change } : i)))

  async function send(file: File, key: string) {
    const form = new FormData()
    form.append('file', file)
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

  function addFiles(files: FileList | null) {
    if (!files) return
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
    picked.forEach(({ file, key }) => void send(file, key))
  }

  return (
    <div className="mt-6">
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
          addFiles(e.dataTransfer.files)
        }}
        className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition ${
          over ? 'border-sky-400 bg-sky-500/10' : 'border-slate-700 hover:border-slate-500'
        }`}
      >
        <p className="font-medium">Drop invoices, packing lists and bills of lading here</p>
        <p className="mt-1 text-sm text-slate-400">or click to choose files (PDF or image)</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files)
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
    </div>
  )
}
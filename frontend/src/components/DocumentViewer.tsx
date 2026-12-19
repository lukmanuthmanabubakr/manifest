import { useEffect, useState } from 'react'

type Loaded = { url: string; type: string }

export function DocumentViewer({ id }: { id: string }) {
  const [file, setFile] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let url = ''
    let cancelled = false
    setFile(null)
    setFailed(false)
    fetch(`${import.meta.env.VITE_API_URL}/documents/${id}/file`, {
      headers: { 'X-API-Key': import.meta.env.VITE_API_KEY ?? '' },
    })
      .then((r) => {
        if (!r.ok) throw new Error('bad status')
        return r.blob()
      })
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setFile({ url, type: blob.type })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])

  const note = 'flex h-full items-center justify-center rounded-lg border border-slate-800 text-slate-400'
  if (failed) return <div className={note}>Could not load this document.</div>
  if (!file) return <div className={note}>Loading document...</div>
  if (file.type.startsWith('image/')) {
    return (
      <div className="h-full overflow-auto rounded-lg border border-slate-800">
        <img src={file.url} alt="Document" className="mx-auto" />
      </div>
    )
  }
  return (
    <iframe
      src={`${file.url}#toolbar=0&navpanes=0&view=FitH`}
      title="Document"
      className="h-full w-full rounded-lg border border-slate-800 bg-white"
    />
  )
}
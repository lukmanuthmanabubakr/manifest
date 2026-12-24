import { useCallback, useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'

// The worker must be set in this same file.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const note = 'flex h-full items-center justify-center text-slate-500'
const MARK =
  'background:rgba(250,204,21,0.55);color:transparent;border-radius:2px;box-shadow:0 0 0 2px rgb(234,179,8)'

const escHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The value as stored, plus the ways a paper might print a number.
function variants(value: string) {
  const out = new Set([value.trim()])
  const n = Number(value.replace(/,/g, ''))
  if (value.trim() !== '' && !Number.isNaN(n)) {
    out.add(n.toLocaleString('en-US'))
    out.add(n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    out.add(n.toFixed(2))
  }
  return [...out].filter((s) => s.length > 1).sort((a, b) => b.length - a.length)
}

export function PdfView({ url, highlight }: { url: string; highlight?: string | null }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [pages, setPages] = useState(0)
  const [missing, setMissing] = useState(false)

  // Draw each page as wide as the panel, whatever the screen size.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const render = useCallback(
    ({ str }: { str: string }) => {
      const safe = escHtml(str)
      if (!highlight) return safe
      const alts = variants(highlight).map((v) => escRe(escHtml(v)))
      if (alts.length === 0) return safe
      const re = new RegExp(`(?<!\\w)(?:${alts.join('|')})(?!\\w)`, 'gi')
      return safe.replace(re, (m) => `<mark data-hit style="${MARK}">${m}</mark>`)
    },
    [highlight],
  )

  // Bring the first match into view once the text layer has redrawn.
  useEffect(() => {
    setMissing(false)
    if (!highlight) return
    const timer = setTimeout(() => {
      const hit = box.current?.querySelector('mark[data-hit]')
      hit?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setMissing(!hit)
    }, 600)
    return () => clearTimeout(timer)
  }, [highlight])

  return (
    <div ref={box} className="h-full overflow-auto rounded-lg border border-slate-800 bg-white">
      {missing && (
        <div className="sticky top-0 z-10 bg-amber-100 px-3 py-2 text-xs text-amber-900">
          Could not find this value in the paper's text. Scanned papers and photos cannot be
          searched, so check the field on the right.
        </div>
      )}
      <Document
        file={url}
        suspense={false}
        onLoadSuccess={({ numPages }) => setPages(numPages)}
        loading={<div className={note}>Loading document...</div>}
        error={<div className={note}>Could not open this PDF.</div>}
      >
        {Array.from({ length: pages }, (_, i) => (
          <Page key={i} pageNumber={i + 1} width={width || undefined} customTextRenderer={render} />
        ))}
      </Document>
    </div>
  )
}
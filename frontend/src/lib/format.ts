import type { Field } from './types'

const LABELS: Record<string, string> = {
  invoiceNumber: 'Invoice no.',
  packingRef: 'Packing list no.',
  containerNumber: 'Container no.',
}

export function label(key: string) {
  if (LABELS[key]) return LABELS[key]
  const words = key.replace(/([A-Z])/g, ' $1').toLowerCase().trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// Fields that many real papers simply do not carry.
const OPTIONAL = ['totalQuantity']

export function isLow(f: Field) {
  const empty = f.value === null || f.value === ''
  if (empty && OPTIONAL.includes(f.name)) return false
  return empty || (f.confidence !== null && f.confidence < 0.7)
}

export function show(key: string, value: string, currency?: string) {
  const last = key.split('.').pop() ?? key
  const n = Number(value.replace(/,/g, ''))
  const isNum = value.trim() !== '' && Number.isFinite(n)

  if (/date$/i.test(last) && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  }
  if (isNum && /(amount|price)$/i.test(last)) {
    const money = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    return currency ? `${currency} ${money}` : money
  }
  if (isNum && /weight$/i.test(last)) {
    return `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} kg`
  }
  if (isNum && /quantity$/i.test(last)) return n.toLocaleString('en-US')
  return value
}

const ORDER = ['description', 'quantity', 'unitPrice', 'amount', 'netWeight', 'grossWeight']
const rank = (c: string) => {
  const i = ORDER.indexOf(c)
  return i === -1 ? 99 : i
}

// Splits "lines.0.quantity" style fields into a header list and table rows.
export function split(fields: Field[]) {
  const head: Field[] = []
  const rows = new Map<number, Record<string, Field>>()
  for (const f of fields) {
    const m = /^lines\.(\d+)\.(.+)$/.exec(f.name)
    if (m) {
      const i = Number(m[1])
      rows.set(i, { ...(rows.get(i) ?? {}), [m[2]]: f })
    } else {
      head.push(f)
    }
  }
  const lines = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r)
  const cols = [...new Set(lines.flatMap((r) => Object.keys(r)))].sort((a, b) => rank(a) - rank(b))
  return { head, lines, cols }
}

// Numbers in a finding read easily: 23108.00 becomes 23,108.00.
export function tidy(type: string, value: string | null, currency?: string) {
  if (value === null || value === '') return 'n/a'
  if (!/^-?\d+(\.\d+)?$/.test(value)) return value
  const dec = value.includes('.') ? value.split('.')[1].length : 0
  const text = Number(value).toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  })
  if (type.includes('WEIGHT')) return `${text} kg`
  if (type.includes('TOTAL') && currency) return `${currency} ${text}`
  return text
}
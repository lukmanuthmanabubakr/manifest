import { useEffect } from 'react'
import type { Field } from '../lib/types'
import { isLow, label, show, split } from '../lib/format'
import { FieldEditor } from './FieldEditor'

const MONEY = ['unitPrice', 'amount']

type Props = { fields: Field[]; currency?: string; focusId?: string | null }

export function FieldsPanel({ fields, currency, focusId }: Props) {
  const { head, lines, cols } = split(fields)
  const low = head.filter(isLow)
  const ordered = [...low, ...head.filter((f) => !isLow(f))]

  // "Show me" jumps here and the field lights up.
  useEffect(() => {
    if (!focusId) return
    document
      .getElementById(`field-${focusId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [focusId])

  return (
    <div>
      {low.length > 0 && (
        <p className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          {low.length} {low.length === 1 ? 'field needs' : 'fields need'} a second look. They are listed first.
        </p>
      )}
      <dl className="divide-y divide-slate-800">
        {ordered.map((f) => (
          <div
            key={f.id}
            id={`field-${f.id}`}
            className={`flex items-baseline justify-between gap-4 py-2 transition-colors ${
              f.id === focusId ? 'rounded bg-yellow-400/15 px-2 ring-1 ring-yellow-400/60' : ''
            }`}
          >
            <dt className="text-sm text-slate-400">{label(f.name)}</dt>
            <dd className={`text-right ${isLow(f) ? 'text-amber-300' : 'text-white'}`}>
              {f.value ? (
                <span className={/container/i.test(f.name) ? 'font-mono' : ''}>
                  {show(f.name, f.value, currency)}
                </span>
              ) : (
                <em className={isLow(f) ? 'opacity-80' : 'text-slate-500'}>
                  {isLow(f) ? 'Not found' : 'Not on this paper'}
                </em>
              )}
              {f.value && isLow(f) && f.confidence !== null && (
                <span className="ml-2 text-xs">({Math.round(f.confidence * 100)}% sure)</span>
              )}
              <FieldEditor fieldId={f.id} value={f.value} />
            </dd>
          </div>
        ))}
      </dl>

      {lines.length > 0 && (
        <>
          <h3 className="mb-2 mt-6 text-sm font-medium text-slate-300">Items</h3>
          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 text-left text-xs text-slate-400">
                <tr>
                  {cols.map((c) => (
                    <th key={c} className={`px-3 py-2 font-medium ${c === 'description' ? '' : 'text-right'}`}>
                      {label(c)}
                      {currency && MONEY.includes(c) ? ` (${currency})` : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((r, i) => (
                  <tr key={i} className="border-t border-slate-800">
                    {cols.map((c) => {
                      const f = r[c]
                      return (
                        <td
                          key={c}
                          id={f ? `field-${f.id}` : undefined}
                          className={`px-3 py-2 ${c === 'description' ? '' : 'text-right tabular-nums'} ${
                            f && isLow(f) ? 'text-amber-300' : ''
                          } ${f && f.id === focusId ? 'bg-yellow-400/20' : ''}`}
                        >
                          {f?.value ? show(c, f.value) : '-'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
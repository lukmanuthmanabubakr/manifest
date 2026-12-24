import { useState } from 'react'

const KEY = 'manifest.reviewer'

export function getReviewer() {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function ReviewerName() {
  const [name, setName] = useState(getReviewer)
  const [editing, setEditing] = useState(!getReviewer())

  function save() {
    const clean = name.trim()
    if (!clean) return
    try {
      localStorage.setItem(KEY, clean)
    } catch {
      // Not saved for next time, still used for this visit.
    }
    setName(clean)
    setEditing(false)
  }

  if (!editing) {
    return (
      <p className="text-sm text-slate-400">
        Reviewing as <span className="text-white">{name}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="ml-2 text-sky-300 hover:underline"
        >
          change
        </button>
      </p>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="flex items-center gap-2 text-sm"
    >
      <label className="text-slate-400">Your name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="for example Amaka"
        className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 focus:border-sky-500 focus:outline-none"
      />
      <button type="submit" className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-sky-200 hover:bg-sky-500/30">
        Save
      </button>
    </form>
  )
}
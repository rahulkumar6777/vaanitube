import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

export function Dialog({ onClose, children, wide, busy }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'wide' : undefined} aria-labelledby="dialog-title"
      onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
      <button className="icon-button close" disabled={busy} aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      {children}
    </dialog>
  )
}

export function Select({ name, title, choices, initial }) {
  return (
    <label>{title}
      <select name={name} defaultValue={initial}>
        <option value="">All {title.toLowerCase()}</option>
        {Object.entries(choices).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  )
}

export function FilterForm({ children, extra, onApply, busy, expanded = false }) {
  const [advanced, setAdvanced] = useState(expanded)
  const [error, setError] = useState('')
  function submit(e) {
    e.preventDefault()
    const filters = {}
    for (const [name, value] of new FormData(e.currentTarget)) {
      if (value.trim()) filters[name] = value.trim()
    }
    if (filters.startAt && filters.endAt && filters.startAt > filters.endAt) {
      return setError('Choose an end date on or after the start date.')
    }
    if (filters.startAt) filters.startAt = new Date(filters.startAt + 'T00:00:00').toISOString()
    if (filters.endAt) {
      const end = new Date(filters.endAt + 'T00:00:00')
      end.setDate(end.getDate() + 1)
      filters.endAt = end.toISOString()
    }
    setError('')
    onApply(filters)
  }
  return (
    <form className="card activity-filters" onSubmit={submit} onReset={() => {
      setError('')
      setAdvanced(false)
      onApply({})
    }}>
      <div className="filter-fields">
        {children}
        <button type="button" className="secondary" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>
          <Icon name="filter" size={17} />{advanced ? 'Fewer filters' : 'More filters'}
        </button>
      </div>
      <div className="filter-fields" hidden={!advanced}>
        <label>From<input type="date" name="startAt" /></label>
        <label>Through<input type="date" name="endAt" /></label>
        {extra}
      </div>
      {error && <p className="notice warning" role="alert">{error}</p>}
      <div className="row filter-actions">
        <small>Newest first · Local time</small>
        <button className="link" type="reset">Reset</button>
        <button className="primary" disabled={busy}>Apply filters</button>
      </div>
    </form>
  )
}

export function Pagination({ view, browse, pagination, busy }) {
  const cursors = view.cursors || []
  if (!cursors.length && !pagination.hasMore) return null
  function go(next) {
    browse({ ...view, cursors: next })
    window.scrollTo(0, 0)
  }
  return (
    <div className="row apart paging">
      <small>Page {cursors.length + 1}</small>
      <div className="row">
        <button className="secondary" disabled={busy || !cursors.length} onClick={() => go(cursors.slice(0, -1))}>
          <Icon name="previous" size={16} />Newer
        </button>
        <button className="secondary" disabled={busy || !pagination.hasMore} onClick={() => go([...cursors, pagination.nextCursor])}>
          Older<Icon name="next" size={16} />
        </button>
      </div>
    </div>
  )
}

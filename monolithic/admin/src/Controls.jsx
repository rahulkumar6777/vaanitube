import { useEffect, useRef } from 'react'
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

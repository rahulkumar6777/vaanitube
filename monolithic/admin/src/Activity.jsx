import { useState } from 'react'
import { Dialog } from './Controls'
import { Icon } from './Icon'

const actions = {
  feature_update: 'Feature updated', maintenance_update: 'Maintenance updated',
  legal_publish: 'Document published', legal_restore: 'Document restored',
}
const resources = { feature_flag: 'Feature flag', maintenance: 'Maintenance', legal_document: 'Legal document' }
const events = {
  login_success: 'Sign-in succeeded', login_failed: 'Sign-in failed', logout: 'Signed out', logout_all: 'All sessions signed out',
  invalid_token: 'Invalid token', token_expired: 'Token expired', token_refreshed: 'Token refreshed',
  refresh_token_reused: 'Refresh token reused', otp_verification_failed: 'OTP verification failed',
  payment_signature_invalid: 'Invalid payment signature', unauthorized_access: 'Unauthorized access',
  admin_access_denied: 'Admin access denied', csrf_violation: 'CSRF violation', rate_limit_exceeded: 'Rate limit exceeded',
}
const severity = { info: 'Info', warning: 'Warning', critical: 'Critical' }
const scopes = { admin: 'Admin', user: 'User' }
const colors = { info: 'blue', warning: 'orange', critical: 'red' }

function label(key) {
  if (!key) return '—'
  const text = key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')
  return (text.charAt(0).toUpperCase() + text.slice(1)).replace(/ Id$/, ' ID')
}

function Select({ name, title, choices }) {
  return (
    <label>{title}
      <select name={name}>
        <option value="">All {title.toLowerCase()}</option>
        {Object.entries(choices).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  )
}

function Filters({ security, browse, busy }) {
  const [advanced, setAdvanced] = useState(false)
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
    browse({ filters })
  }
  return (
    <form className="card activity-filters" onSubmit={submit} onReset={() => {
      setError('')
      setAdvanced(false)
      browse({})
    }}>
      <div className="filter-fields">
        {security ? <>
          <Select name="event" title="Events" choices={events} />
          <Select name="severity" title="Severities" choices={severity} />
          <Select name="scope" title="Scopes" choices={scopes} />
        </> : <>
          <Select name="action" title="Actions" choices={actions} />
          <Select name="resource" title="Resources" choices={resources} />
        </>}
        <button type="button" className="secondary" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>
          <Icon name="filter" size={17} />{advanced ? 'Fewer filters' : 'More filters'}
        </button>
      </div>
      <div className="filter-fields" hidden={!advanced}>
        <label>From<input type="date" name="startAt" /></label>
        <label>Through<input type="date" name="endAt" /></label>
        <label>{security ? 'User ID' : 'Actor ID'}<input name={security ? 'userId' : 'actorId'} maxLength={128} placeholder="Exact ID" /></label>
        {!security && <label>Resource ID<input name="resourceId" maxLength={128} placeholder="e.g. terms" /></label>}
        <label>Request ID<input name="requestId" maxLength={128} placeholder="Exact ID" /></label>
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

function display(value, key) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Enabled' : 'Disabled'
  if (key.endsWith('At')) return new Date(value).toLocaleString()
  return String(value)
}

function Changes({ before, after }) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
  return (
    <div className="change-table">
      <div><b>Field</b><b>Before</b><b>After</b></div>
      {keys.map(key => (
        <div key={key}>
          <span>{label(key)}</span>
          <span>{display(before[key], key)}</span>
          <span className={before[key] !== after[key] ? 'changed' : ''}>{display(after[key], key)}</span>
        </div>
      ))}
    </div>
  )
}

function RecordDetails({ item, security, onClose }) {
  const fields = security ? [
    ['Event', item.event], ['Severity', severity[item.severity]], ['Scope', scopes[item.scope]],
    ['User ID', item.userId || 'Anonymous'],
  ] : [
    ['Resource', resources[item.resource]], ['Resource ID', item.resourceId], ['Reason', item.reason],
    ['Actor', label(item.actorType)], ['Actor ID', item.actorId],
  ]
  fields.push(['Time', new Date(item.createdAt).toLocaleString()], ['IP address', item.ipAddress],
    ['User agent', item.userAgent], ['Request ID', item.requestId], ['Record ID', item._id])
  return (
    <Dialog wide onClose={onClose}>
      <h2 id="dialog-title">{security ? events[item.event] || label(item.event) : actions[item.action] || label(item.action)}</h2>
      {!security && <Changes before={item.before} after={item.after} />}
      <dl className="record-details">
        {fields.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value || '—'}</dd></div>)}
      </dl>
      <div className="actions"><button className="secondary" onClick={onClose}>Done</button></div>
    </Dialog>
  )
}

export default function Activity({ page, view, browse, data, detail, selectRecord, busy }) {
  const security = page === 'security-events'
  const rows = security ? data?.events : data?.logs
  const filtered = Object.keys(view.filters || {}).length > 0
  return (
    <>
      <Filters security={security} browse={browse} busy={busy} />
      {rows && <section className="card record-list" aria-busy={busy}>
        <div className="row apart list-title">
          <h2>{security ? 'Authentication and access' : 'Platform changes'}</h2>
          <small>{filtered ? 'Filtered · ' : ''}{rows.length} {rows.length === 1 ? 'record' : 'records'}</small>
        </div>
        {rows.length === 0 && <div className="empty">
          <span className="tile blue"><Icon name={security ? 'shield' : 'audit'} size={30} /></span>
          <h2>{filtered ? 'No matching records' : 'No activity yet'}</h2>
          <p>{filtered ? 'Try a different date range or reset your filters.' : 'New records will appear here.'}</p>
        </div>}
        {rows.map(item => {
          const icon = security ? 'shield' : item.resource === 'legal_document' ? 'legal' : item.resource === 'maintenance' ? 'calendar' : 'flags'
          const color = security ? colors[item.severity] : icon === 'flags' ? 'purple' : 'blue'
          return (
            <button className="record row" key={item._id} disabled={busy} onClick={() => selectRecord(item._id)}>
              <span className={'tile ' + color}><Icon name={icon} /></span>
              <span className="record-text expand">
                <b>{security ? events[item.event] || label(item.event) : actions[item.action] || label(item.action)}</b>
                <small>{security ? (scopes[item.scope] || 'Unknown scope') + ' · ' + (item.ipAddress || 'Unknown IP') : item.reason}</small>
              </span>
              <span className={'pill ' + (security ? color : 'gray')}>{security ? severity[item.severity] : label(item.resourceId)}</span>
              <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              <Icon name="next" size={17} />
            </button>
          )
        })}
      </section>}
      {detail && <RecordDetails item={detail} security={security} onClose={() => selectRecord(null)} />}
    </>
  )
}

import { useState } from 'react'
import { Icon } from './Icon'
import { SignInForm } from './SignIn'
import { saveSetting } from './api'

const features = {
  registration: ['Registration', 'Allow new viewer and creator accounts.', 'blue'],
  login: ['User sign-in', 'Allow sign-in on the public dashboard and mobile app.', 'purple'],
  channelCreation: ['Channel creation', 'Allow creators to start new channel orders.', 'orange'],
  videoUpload: ['Video uploads', 'Configure uploads for creator channels.', 'blue', true],
  payments: ['Payments', 'Allow new channel payments. Existing orders can still be verified.', 'green'],
  comments: ['Comments', 'Configure viewer comments on videos.', 'purple', true],
  liveStreaming: ['Live streaming', 'Configure live broadcasts for creators.', 'red', true],
}

function windowState(schedule) {
  const mode = schedule.maintenanceMode
  if (!mode.enabled) return 'Off'
  if (schedule.active) return 'Active'
  return Date.parse(mode.endAt) <= Date.now() ? 'Ended' : 'Scheduled'
}

function localDate(value) {
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function Shortcuts({ settings }) {
  const flags = Object.values(settings.flags.features)
  const enabled = flags.filter(Boolean).length
  const mode = settings.schedule.maintenanceMode
  return (
    <div className="pair shortcuts">
      <a href="#features" className="card">
        <span className="tile purple"><Icon name="flags" /></span>
        <div><h2>Feature flags</h2><p>{enabled} of {flags.length} enabled</p></div>
        <Icon name="next" />
      </a>
      <a href="#maintenance" className="card">
        <span className="tile blue"><Icon name="calendar" /></span>
        <div><h2>Maintenance</h2><p>{mode.enabled ? windowState(settings.schedule) + ' · ' + new Date(mode.startAt).toLocaleString() : 'No window scheduled'}</p></div>
        <Icon name="next" />
      </a>
    </div>
  )
}

export function Features({ flags, onEdit }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const entries = Object.entries(flags.features)
  const enabled = entries.filter(([, value]) => value).length
  const visible = entries.filter(([key, value]) => {
    const matches = (features[key]?.[0] || key).toLowerCase().includes(query.trim().toLowerCase())
    return matches && (filter === 'All' || value === (filter === 'Enabled'))
  })
  return (
    <section className="card feature-card">
      <div className="filters row apart">
        <div className="filters-group">
          {['All', 'Enabled', 'Disabled'].map((label, index) => (
            <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
              {label} <span>{[entries.length, enabled, entries.length - enabled][index]}</span>
            </button>
          ))}
        </div>
        <span className="input-icon"><Icon name="search" size={18} />
          <input aria-label="Search features" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search features" />
        </span>
      </div>
      {visible.map(([key, value]) => {
        const [title, description, color, planned] = features[key] || [key, '', 'blue', true]
        return (
          <div className="feature row" key={key}>
            <span className={'tile ' + color}><Icon name={key === 'login' ? 'lock' : key} /></span>
            <div className="expand">
              <b>{title}</b>{planned && <span className="tag">Config only</span>}
              <p>{description}</p>
            </div>
            <span className="value">{value ? 'Enabled' : 'Disabled'}</span>
            <button className="switch" role="switch" aria-label={title} aria-checked={value}
              onClick={() => onEdit({ feature: key, title, enabled: !value, version: flags.version })}>
              <span />
            </button>
          </div>
        )
      })}
      {!visible.length && <p className="empty">No matching flags. Try another search or filter.</p>}
      <div className="footnote row"><Icon name="info" size={17} />Config only flags are saved for features that have no connected API route yet.</div>
    </section>
  )
}

export function Maintenance({ schedule, onEdit }) {
  const mode = schedule.maintenanceMode
  const state = windowState(schedule)
  const current = state === 'Active' || state === 'Scheduled'
  const edit = enabled => onEdit({ ...mode, enabled, current, title: 'Maintenance', version: schedule.version })
  return (
    <>
      <section className="card maintenance">
        <div className="row apart">
          <div className="row"><span className="tile blue"><Icon name="calendar" /></span>
            <h2>Maintenance window</h2></div>
          <span className={'pill ' + (current ? 'orange' : 'gray')}>{state}</span>
        </div>
        {mode.enabled ? (
          <dl>
            <div><dt>Mode</dt><dd>{mode.mode === 'full' ? 'Full maintenance' : 'Read-only'}</dd></div>
            <div><dt>Starts</dt><dd>{new Date(mode.startAt).toLocaleString()}</dd></div>
            <div><dt>Ends</dt><dd>{new Date(mode.endAt).toLocaleString()}</dd></div>
            <div><dt>Message</dt><dd>{mode.message}</dd></div>
          </dl>
        ) : (
          <div className="empty">
            <span className="tile blue"><Icon name="calendar" size={32} /></span>
            <h2>No maintenance scheduled</h2>
            <p>Choose a start time, duration and message for the next window.</p>
          </div>
        )}
        <div className="actions">
          {current && <button className="secondary danger" onClick={() => edit(false)}>{schedule.active ? 'End maintenance' : 'Cancel window'}</button>}
          <button className="primary" onClick={() => edit(true)}>
            {!current && <Icon name="plus" size={18} />}{current ? 'Edit window' : 'Schedule maintenance'}
          </button>
        </div>
        {mode.updateAt && <div className="last"><b>Last change · {new Date(mode.updateAt).toLocaleString()}</b>
          <p>{mode.reason}</p><small>Admin ID {mode.updateBy}</small></div>}
      </section>
      <p className="notice row"><Icon name="info" />Read-only pauses registration. Full maintenance also pauses public sign-in and token refresh. Admin access stays available.</p>
    </>
  )
}

function WindowFields({ change }) {
  const [start] = useState(() => Math.ceil(Date.now() / 900000) * 900000)
  return (
    <>
      <label>Mode<select name="mode" defaultValue={change.mode}>
        <option value="full">Full maintenance</option><option value="read-only">Read-only</option>
      </select></label>
      <div className="date-fields">
        <label>Start<input type="datetime-local" required name="start" defaultValue={localDate(change.current ? change.startAt : start)} /></label>
        <label>End<input type="datetime-local" required name="end" defaultValue={localDate(change.current ? change.endAt : start + 3600000)} /></label>
      </div>
      <small>Local time · {Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
      <label>Maintenance message<textarea required name="message" rows={2} maxLength={300}
        placeholder="What should viewers know?" defaultValue={change.current ? change.message : ''} /></label>
    </>
  )
}

export function ChangeForm({ change, session, onSession, onClose, onReload, onSaved }) {
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [verify, setVerify] = useState(false)
  const [busy, setBusy] = useState(false)
  const { feature, enabled, title, version } = change
  const action = enabled ? 'Enable' : 'Disable'
  const heading = feature ? action + ' ' + title.toLowerCase() + '?' : enabled
    ? (change.current ? 'Edit maintenance window' : 'Schedule maintenance') : 'Stop or cancel maintenance?'

  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const reason = data.get('reason').trim()
    if (reason.length < 5) return setError('Enter a reason with at least 5 characters.')
    const body = { enabled, reason, version }
    if (feature) {
      body.feature = feature
    } else if (enabled) {
      const start = new Date(data.get('start'))
      const end = new Date(data.get('end'))
      if (!(end > start && end > Date.now())) return setError('End time must be after the start and in the future.')
      body.mode = data.get('mode')
      body.startAt = start.toISOString()
      body.endAt = end.toISOString()
      body.message = data.get('message').trim()
      if (!body.message) return setError('Enter a maintenance message.')
    } else {
      body.startAt = null
      body.endAt = null
    }

    setError('')
    setBusy(true)
    try {
      const result = await saveSetting(session.token, feature ? 'features' : 'maintenances', body)
      onSaved(result)
    } catch (err) {
      if (err.status === 401) setVerify(true)
      else if (err.status === 409) setConflict(true)
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h2 id="dialog-title">{verify ? 'Confirm your identity' : heading}</h2>
      {verify && <SignInForm message="Sign in again, then review and submit your change." onSuccess={next => {
        onSession(next)
        setVerify(false)
      }} />}
      <form className="change-form" hidden={verify} onSubmit={submit}>
        {feature && <p>{title} will be {enabled ? 'enabled' : 'disabled'} after you confirm this change.</p>}
        {feature === 'login' && !enabled && <p className="notice warning">Public sign-in will stop. Administrators can still sign in here.</p>}
        {!feature && enabled && <WindowFields change={change} />}
        {!feature && !enabled && <p>This clears the current window and its message.</p>}
        <label>Reason for change<textarea rows={2} name="reason" minLength={5} maxLength={500} required placeholder="Explain this change in at least 5 characters" /></label>
        {error && <p className="notice warning" role="alert">{error}</p>}
        {conflict && <p className="notice warning" role="alert">Settings have changed since you opened this form. Reload and review the latest version before editing again.</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose} disabled={busy}>Back</button>
          {conflict ? <button type="button" className="primary" onClick={onReload}>Reload settings</button>
            : <button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : feature ? action + ' feature' : enabled ? 'Save window' : 'Clear window'}</button>}
        </div>
      </form>
    </>
  )
}

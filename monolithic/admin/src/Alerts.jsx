import { useState } from 'react'
import { saveSetting, testChannel } from './api'
import { Dialog, FilterForm, Select } from './Controls'
import { Icon } from './Icon'
import { SignInForm } from './SignIn'

const tabs = { alerts: 'Incidents', 'notification-deliveries': 'Deliveries', 'notification-channels': 'Channels & workers' }
const types = {
  dependency_unavailable: 'Dependency unavailable', worker_failed: 'Worker failed', worker_stale: 'Worker stale',
  high_error_rate: 'High error rate', high_latency: 'High latency', high_memory_usage: 'High memory usage',
  maintenance_active: 'Maintenance active',
}
const sources = { mongodb: 'MongoDB', redis: 'Redis', storage: 'Storage', smtp: 'SMTP', api: 'API', worker: 'Worker', process: 'Process', maintenance: 'Maintenance' }
const severity = { critical: 'Critical', warning: 'Warning', info: 'Info' }
const states = { open: 'Open', acknowledged: 'Acknowledged', resolved: 'Resolved' }
const channels = { discord: 'Discord', email: 'Email' }
const deliveries = { pending: 'Pending', sending: 'Sending', sent: 'Sent', failed: 'Failed', skipped: 'Skipped' }
const messages = {
  test_notification: 'Channel test', platform_alert_opened: 'Incident opened',
  platform_alert_recovered: 'Recovery', platform_alert_reminder: 'Reminder',
}
const colors = {
  critical: 'red', warning: 'orange', info: 'blue', open: 'orange', acknowledged: 'blue', resolved: 'green',
  pending: 'orange', sending: 'blue', sent: 'green', failed: 'red', skipped: 'gray',
}
const formatTime = value => value ? new Date(value).toLocaleString() : '—'

function Status({ value }) {
  return <span className={'pill ' + (colors[value] || 'gray')}>{states[value] || deliveries[value] || severity[value] || value}</span>
}

function MonitoringFilters({ view, browse, busy, history }) {
  const extra = history
    ? <label>Alert ID<input name="alertId" placeholder="Exact ID" defaultValue={view.filters?.alertId} pattern="[a-fA-F0-9]{24}" /></label>
    : <label>Target<input name="target" maxLength={128} placeholder="e.g. primary" pattern="[a-zA-Z0-9._\-]+" /></label>
  return (
    <FilterForm busy={busy} expanded={Boolean(view.filters?.alertId)} extra={extra}
      onApply={filters => browse({ tab: view.tab, filters, preset: Object.keys(filters).length ? view.preset : undefined })}>
      {history ? <>
        <Select name="channel" title="Channels" choices={channels} initial={view.preset ? view.filters?.channel : undefined} />
        <Select name="status" title="Statuses" choices={deliveries} />
      </> : <>
        <Select name="status" title="Statuses" choices={states} />
        <Select name="severity" title="Severities" choices={severity} />
        <Select name="source" title="Sources" choices={sources} />
        <Select name="type" title="Types" choices={types} />
      </>}
    </FilterForm>
  )
}

function Delivery({ item, highlight }) {
  return (
    <details className={'delivery' + (highlight ? ' highlight' : '')}>
      <summary className="record row">
        <span className="tile blue"><Icon name={item.channel === 'email' ? 'mail' : 'discord'} /></span>
        <span className="record-text expand">
          <b>{channels[item.channel]} · {messages[item.type]}</b>
          <small>{item.payload.title} · Attempt {item.attempts} of {item.maxAttempts}</small>
        </span>
        <Status value={item.status} />
        <time dateTime={item.createdAt}>{formatTime(item.createdAt)}</time>
        <Icon name="down" size={17} />
      </summary>
      <dl className="record-details">
        <div><dt>Message</dt><dd>{item.payload.message}</dd></div>
        <div><dt>Destination</dt><dd>{item.channel === 'email' ? 'Admin ' + item.recipientId : 'Emergency channel'}</dd></div>
        {item.lastErrorCode && <div><dt>Last result</dt><dd>{item.lastErrorCode}</dd></div>}
        {item.nextAttemptAt && item.status === 'pending' && <div><dt>Next attempt</dt><dd>{formatTime(item.nextAttemptAt)}</dd></div>}
        {item.sentAt && <div><dt>Provider accepted</dt><dd>{formatTime(item.sentAt)}</dd></div>}
        {item.alertId && <div><dt>Alert ID</dt><dd>{item.alertId}</dd></div>}
        <div><dt>Notification ID</dt><dd>{item.notificationId}</dd></div>
      </dl>
    </details>
  )
}

function Worker({ title, worker }) {
  const state = !worker.enabled ? 'Disabled' : worker.stale ? 'Stale' : worker.lastOutcome === 'failed' ? 'Failed'
    : worker.running ? 'Running' : worker.lastOutcome === 'ready' ? 'Ready' : 'Starting'
  const color = !worker.enabled ? 'gray' : worker.stale || state === 'Failed' ? 'red' : 'green'
  return (
    <section className="card worker">
      <div className="row apart"><h2>{title}</h2><span className={'pill ' + color}>{state}</span></div>
      <dl className="record-details">
        <div><dt>Interval</dt><dd>{worker.intervalMs / 1000} s</dd></div>
        <div><dt>Last success</dt><dd>{formatTime(worker.lastSucceededAt)}</dd></div>
        {worker.lastErrorCode && <div><dt>Last error</dt><dd>{worker.lastErrorCode}</dd></div>}
        {worker.bufferedIncidents != null && <>
          <div><dt>Incident storage</dt><dd>{worker.persistenceUnavailable ? 'Unavailable' : worker.lastSucceededAt ? 'Available' : '—'}</dd></div>
          <div><dt>In memory / dropped</dt><dd>{worker.bufferedIncidents} / {worker.droppedBuffers}</dd></div>
        </>}
      </dl>
    </section>
  )
}

function Channels({ data, onTest }) {
  const { platform, notifications, notificationPolicy: policy } = data.workers
  const emailPolicy = !policy.adminEmailEnabled ? 'Alert emails off' : policy.warningEmailEnabled ? 'Warnings and critical alerts' : 'Critical alerts only'
  return (
    <>
      <section className="card channel-panel">
        <div className="list-title"><h2>Notification channels</h2><small>Last recorded delivery for each channel</small></div>
        {data.channels.map(({ channel, lastRecordedDelivery: last }) => (
          <div key={channel} className="row channel-row">
            <span className="tile blue"><Icon name={channel === 'email' ? 'mail' : 'discord'} /></span>
            <div className="expand"><b>{channels[channel]}</b>
              <small>{channel === 'email' ? emailPolicy : 'Warnings and critical alerts'} · {last ? formatTime(last.updatedAt) : 'No deliveries yet'}</small>
            </div>
            {last && <Status value={last.status} />}
            <button className="secondary" onClick={() => onTest(channel)}>Test {channels[channel]}</button>
          </div>
        ))}
      </section>
      <div className="row apart"><h2>Workers</h2><small>This API process only</small></div>
      <div className="pair">
        <Worker title="Platform monitoring" worker={platform} />
        <Worker title="Notification delivery" worker={notifications} />
      </div>
      {!notifications.enabled && <p className="notice">Queued messages need a running notification worker. Check the designated worker instance.</p>}
    </>
  )
}

function Incident({ item, onAction, browse, onClose }) {
  return (
    <Dialog wide onClose={onClose}>
      <h2 id="dialog-title">{sources[item.source]} · {types[item.type]}</h2>
      <div className="row"><Status value={item.severity} /><Status value={item.status} /></div>
      <p className="incident-message">{item.message}</p>
      <dl className="record-details">
        <div><dt>Target</dt><dd>{item.target}</dd></div>
        <div><dt>First seen</dt><dd>{formatTime(item.firstSeenAt)}</dd></div>
        <div><dt>Last seen</dt><dd>{formatTime(item.lastSeenAt)} · {item.observations} observations</dd></div>
        {item.acknowledgedAt && <div><dt>Acknowledged</dt><dd>{formatTime(item.acknowledgedAt)} · {item.acknowledgedBy}</dd></div>}
        {item.resolvedAt && <>
          <div><dt>Resolved</dt><dd>{formatTime(item.resolvedAt)} · {item.resolvedBy}</dd></div>
          <div><dt>Reason</dt><dd>{item.resolutionReason}</dd></div>
        </>}
        <div><dt>Alert ID</dt><dd>{item._id}</dd></div>
      </dl>
      <div className="row apart delivery-heading">
        <h2>Recent deliveries</h2>
        <button className="link" onClick={() => browse({ tab: 'notification-deliveries', filters: { alertId: item._id }, preset: item._id })}>View all</button>
      </div>
      {item.deliveries.length ? item.deliveries.map(row => <Delivery key={row._id} item={row} />) : <p>No deliveries recorded.</p>}
      <div className="actions">
        <button className="secondary" onClick={onClose}>Close details</button>
        {item.status !== 'resolved' && <button className="secondary" onClick={() => onAction('resolve')}>Resolve</button>}
        {item.status === 'open' && <button className="primary" onClick={() => onAction('acknowledge')}>Acknowledge</button>}
      </div>
    </Dialog>
  )
}

function ActionForm({ action, session, onSession, onClose, onSaved }) {
  const { operation, channel, item } = action
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [verify, setVerify] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const resolve = operation === 'resolve'
  const title = channel ? 'Test ' + channels[channel] : resolve ? 'Resolve incident' : 'Acknowledge incident'
  async function submit(e) {
    e.preventDefault()
    if (saving || conflict) return
    if (reason.trim().length < 5) return setError('Enter at least 5 characters.')
    setSaving(true)
    setError('')
    try {
      if (channel) {
        const result = await testChannel(session.token, channel, reason.trim())
        onSaved('Test queued for ' + channels[channel], {
          tab: 'notification-deliveries', filters: { channel }, testId: result.notificationId, preset: channel,
        })
      } else {
        await saveSetting(session.token, 'alerts/' + item._id + '/' + operation, { reason: reason.trim() })
        onSaved(resolve ? 'Incident resolved' : 'Incident acknowledged')
      }
    } catch (err) {
      if (err.status === 401) setVerify(true)
      else if (err.status === 409 || err.status === 404) setConflict(true)
      else if (err.status === 429) setError('Test limit reached. Wait a minute before trying again.')
      else setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Dialog onClose={onClose} busy={saving}>
      <h2 id="dialog-title">{verify ? 'Confirm your identity' : title}</h2>
      {verify ? <SignInForm message="Sign in again, then confirm your action." onSuccess={next => { onSession(next); setVerify(false) }} /> :
        <form className="change-form" onSubmit={submit}>
          {item && <p>{sources[item.source]} · {item.message}</p>}
          <p className={'notice' + (resolve ? ' warning' : '')}>
            {channel ? channel === 'email' ? 'A test will be queued for your active admin email.' : 'A test will be queued for the configured emergency Discord channel.'
              : resolve ? 'Manual resolution sends no recovery notice. If the problem continues, monitoring can open another incident.'
                : 'Acknowledging stops future reminders. The incident stays active until it is resolved.'}
          </p>
          <label>Reason<textarea rows={3} required minLength={5} maxLength={500} value={reason}
            onChange={e => setReason(e.target.value)} placeholder="Explain this action for the audit log" /></label>
          {error && <p role="alert" className="notice warning">{error}</p>}
          {conflict && <p role="alert" className="notice warning">This incident has changed. Reload to see its latest status.</p>}
          <div className="actions">
            <button className="secondary" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            {conflict ? <button className="primary" type="button" onClick={() => onSaved('Incident list refreshed')}>Reload incidents</button> :
              <button className="primary" disabled={saving}>{saving ? 'Saving…' : channel ? 'Queue test' : title}</button>}
          </div>
        </form>}
    </Dialog>
  )
}

export default function Alerts({ view, browse, data, detail, selectRecord, summary, busy, session, onSession, onSaved }) {
  const [action, setAction] = useState(null)
  const tab = view.tab || 'alerts'
  const history = tab === 'notification-deliveries'
  const rows = history ? data?.deliveries : data?.alerts
  const test = view.testId && rows?.find(row => row.notificationId === view.testId)
  return (
    <>
      <div className="row legal-tabs alert-tabs" role="group" aria-label="Alert views">
        {Object.entries(tabs).map(([key, title]) => (
          <button key={key} aria-pressed={key === tab} onClick={() => { if (tab !== key) browse({ tab: key }) }}>{title}</button>
        ))}
      </div>
      {tab === 'alerts' && (summary?.unavailable ?
        <p role="status" className="notice warning">Active alert count unavailable. Use Refresh to try again.</p> :
        <section className="card alert-counts" aria-label="Global incident counts">
          {[['active', 'Active incidents', 'bell', 'blue'], ['open', 'Open', 'error', 'orange'], ['acknowledged', 'Acknowledged', 'check', 'green']].map(([key, title, icon, color]) =>
            <div className="row" key={key}><span className={'tile ' + color}><Icon name={icon} /></span>
              <div><small>{title}</small><strong>{summary?.[key] ?? '—'}</strong></div>
            </div>)}
        </section>)}
      {tab === 'notification-channels' ? data && <Channels data={data} onTest={channel => setAction({ channel })} /> : <>
        <MonitoringFilters key={tab + (view.preset || '')} view={view} browse={browse} busy={busy} history={history} />
        {test && <p role="status" className="notice row">{channels[test.channel]} test <Status value={test.status} /></p>}
        {rows && <section className="card record-list">
          <div className="row apart list-title">
            <h2>{history ? 'Delivery history' : 'Incident history'}</h2>
            <small>{Object.keys(view.filters || {}).length ? 'Filtered · ' : ''}{rows.length} {rows.length === 1 ? 'record' : 'records'}</small>
          </div>
          {!rows.length && <div className="empty">
            <span className="tile blue"><Icon name={history ? 'mail' : 'bell'} size={30} /></span>
            <h2>{Object.keys(view.filters || {}).length ? 'No matching records' : history ? 'No deliveries yet' : 'No incidents yet'}</h2>
            <p>Try a different filter or refresh to check for updates.</p>
          </div>}
          {rows.map(item => history ? <Delivery key={item._id} item={item} highlight={item.notificationId === view.testId} /> :
            <button key={item._id} className="record row" onClick={() => selectRecord(item._id)} disabled={busy}>
              <span className={'tile ' + (item.status === 'resolved' ? 'green' : colors[item.severity])}>
                <Icon name={item.status === 'resolved' ? 'check' : item.severity === 'info' ? 'info' : 'error'} />
              </span>
              <span className="record-text expand">
                <b>{sources[item.source]} · {types[item.type]}</b>
                <small>{severity[item.severity]} · {item.message}</small>
              </span>
              <Status value={item.status} />
              <time dateTime={item.createdAt}>{formatTime(item.createdAt)}</time>
              <Icon name="next" size={17} />
            </button>)}
        </section>}
      </>}
      {detail && !action && <Incident item={detail} browse={browse} onClose={() => selectRecord(null)}
        onAction={operation => setAction({ operation, item: detail })} />}
      {action && <ActionForm action={action} session={session} onSession={onSession} onClose={() => setAction(null)}
        onSaved={(message, next) => { setAction(null); onSaved(message, next) }} />}
    </>
  )
}

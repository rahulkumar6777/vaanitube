import { useCallback, useEffect, useRef, useState } from 'react'
import { getHealth, getMonitoring, getPlatform, getSettings, refreshSession, signOut } from './api'
import { createPlatformAlertPolling } from './platform-alert-polling'
import Alerts from './Alerts'
import { Brand, Icon } from './Icon'
import SignIn from './SignIn'
import Health from './Health'
import Legal from './Legal'
import Activity from './Activity'
import { Dialog, Pagination } from './Controls'
import { Features, Maintenance, Shortcuts, ChangeForm } from './Settings'
import './App.css'

const pages = {
  overview: ['Overview', 'overview'],
  health: ['System health', 'pulse'],
  alerts: ['Alerts', 'bell'],
  features: ['Feature flags', 'flags'],
  maintenance: ['Maintenance', 'calendar'],
  legal: ['Legal documents', 'legal'],
  audit: ['Audit logs', 'audit'],
  'security-events': ['Security events', 'shield'],
}

function currentPage() {
  const page = window.location.hash.slice(1)
  return Object.hasOwn(pages, page) ? page : 'overview'
}

function Workspace({ session, onSession, onHelp, onExit }) {
  const [page, setPage] = useState(currentPage)
  const [open, setOpen] = useState(false)
  const [account, setAccount] = useState(false)
  const [health, setHealth] = useState(null)
  const [settings, setSettings] = useState(null)
  const [view, setView] = useState({})
  const [records, setRecords] = useState(null)
  const [detail, setDetail] = useState(null)
  const isActivity = page === 'audit' || page === 'security-events'
  const monitoring = page === 'alerts'
  const resource = monitoring ? view.tab || 'alerts' : page === 'legal' ? 'legal/' + (view.type || 'terms') : isActivity ? page : null
  const [summary, setSummary] = useState(null)
  const poller = useRef(null)
  const [change, setChange] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [leaving, setLeaving] = useState(false)
  const [success, setSuccess] = useState('')
  const latest = useRef(0)
  const selectedId = useRef(null)
  const title = pages[page][0]
  const cancelPending = useCallback(() => {
    latest.current++
  }, [])

  const load = useCallback(async () => {
    const id = ++latest.current
    setBusy(true)
    try {
      const recordId = selectedId.current
      const cursor = view.cursors?.at(-1)
      const query = { ...view.filters, ...(cursor && { cursor }) }
      let requests
      if (monitoring) requests = [getMonitoring(session.token, resource, recordId, query)]
      else if (resource) requests = [recordId ? getPlatform(session.token, resource + '/' + recordId)
        : getPlatform(session.token, resource, query)]
      else requests = [getHealth(session.token), getSettings(session.token)]
      const results = await Promise.allSettled(requests)
      if (latest.current !== id) return
      const failures = results.filter(result => result.status === 'rejected').map(result => result.reason)
      if (failures.some(e => e.status === 403)) return onExit('Administrator access required.')
      if (failures.some(e => e.status === 401)) {
        const next = await refreshSession()
        if (latest.current === id) onSession(next)
        return
      }
      setError(failures[0]?.message || '')
      if (resource) {
        if (recordId) setDetail(results[0].value || null)
        else setRecords(results[0].value || null)
        return
      }
      setHealth(results[0].value || null)
      setSettings(results[1].value || null)
    } catch (err) {
      if (id !== latest.current) return
      if (err.status === 401 || err.status === 403) onExit('Your session ended. Please sign in again.')
      else setError(err.message)
    } finally {
      if (id === latest.current) setBusy(false)
    }
  }, [session, onSession, onExit, resource, view, monitoring])

  useEffect(() => {
    if (leaving) return
    let active = true
    let retryTimer
    const polling = createPlatformAlertPolling({
      request: signal => getPlatform(session.token, 'alerts/summary', {}, signal),
      onUpdate: setSummary,
      async onError(error) {
        setSummary({ unavailable: true })
        if (error.status === 403) return onExit('Administrator access required.')
        if (error.status !== 401) return
        try {
          const next = await refreshSession()
          if (active) onSession(next)
        } catch (err) {
          if (!active) return
          if (err.status === 401 || err.status === 403) onExit('Your session ended. Please sign in again.')
          else {
            setError(err.message)
            retryTimer = setTimeout(polling.start, 30000)
          }
        }
      },
    })
    poller.current = polling
    polling.start()
    return () => {
      active = false
      clearTimeout(retryTimer)
      polling.stop()
    }
  }, [session, onSession, onExit, leaving])

  function refresh() {
    if (monitoring) poller.current?.refresh()
    load()
  }

  function selectRecord(id) {
    selectedId.current = id
    if (id) return load()
    cancelPending()
    setDetail(null)
    setBusy(false)
  }

  function browse(next) {
    cancelPending()
    selectedId.current = null
    setDetail(null)
    setError('')
    setRecords(null)
    setView(next)
  }

  useEffect(() => {
    function navigate() {
      cancelPending()
      selectedId.current = null
      setSuccess('')
      setRecords(null)
      setDetail(null)
      setView({})
      setError('')
      setPage(currentPage())
      setOpen(false)
      setAccount(false)
      setChange(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [cancelPending])

  useEffect(() => {
    document.title = title + ' · VaaniTube Admin'
    const update = () => {
      if (!document.hidden) load()
    }
    const start = setTimeout(update, 0)
    const timer = resource ? null : setInterval(update, 30000)
    document.addEventListener('visibilitychange', update)
    return () => {
      cancelPending()
      clearTimeout(start)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [load, title, cancelPending, resource])

  // Keep the first page current without interrupting a dialog or changing older pages.
  useEffect(() => {
    if (!monitoring || busy || detail || view.cursors?.length || leaving || error) return
    const pending = view.testId && records?.deliveries?.some(item =>
      item.notificationId === view.testId && ['pending', 'sending'].includes(item.status))
    const timer = setTimeout(() => {
      if (!document.hidden) load()
    }, pending ? 5000 : 30000)
    return () => clearTimeout(timer)
  }, [monitoring, busy, detail, view, records, load, leaving, error])

  useEffect(() => {
    if (!success) return
    const timeout = setTimeout(() => setSuccess(''), 4500)
    return () => clearTimeout(timeout)
  }, [success])

  async function logout() {
    setLeaving(true)
    cancelPending()
    try {
      await signOut()
      onExit('')
    } catch {
      setError('Could not confirm sign-out. Check your connection and try again.')
      setLeaving(false)
      setBusy(false)
    }
    setAccount(false)
  }

  function saved(result) {
    setSettings(previous => change.feature
      ? { ...previous, flags: result }
      : { ...previous, schedule: { ...result, active: result.maintenanceMode.enabled && Date.parse(result.maintenanceMode.startAt) <= Date.now() } })
    setSuccess(change.feature ? change.title + (change.enabled ? ' enabled' : ' disabled') : change.enabled ? 'Maintenance window saved' : 'Maintenance window cleared')
    setChange(null)
    load()
  }

  const bellTitle = summary?.unavailable ? 'Alert count unavailable' : summary ? summary.active + ' active alerts' : 'Checking alerts'
  return (
    <div className="workspace" onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false)
    }}>
      <header className="top">
        <button className="icon-button hamburger" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" /></button>
        <a className="home" href="#overview"><Brand /><span>Admin console</span></a>
        <div className="row top-actions">
          <a className="icon-button bell" href="#alerts" aria-label={bellTitle} title={bellTitle}
            onClick={() => { if (monitoring && resource !== 'alerts') browse({}) }}>
            <Icon name="bell" size={22} />
            {summary?.unavailable ? <b className="gray">?</b> : summary?.active > 0 &&
              <b className="red">{summary.active > 99 ? '99+' : summary.active}</b>}
          </a>
          <button className="icon-button" onClick={onHelp} aria-label="Help"><Icon name="help" size={22} /></button>
          <button className="profile" aria-label="Admin account" onClick={() => setAccount(true)}>
            <Icon name="shield" size={22} />
          </button>
        </div>
      </header>
      {open && <button className="scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside className={open ? 'open' : ''}>
        <nav aria-label="Main">
          {Object.entries(pages).map(([key, [label, icon]]) => (
            <a key={key} href={'#' + key} aria-current={key === page ? 'page' : undefined}
              onClick={() => setOpen(false)}><Icon name={icon} />{label}</a>
          ))}
        </nav>
        <button className="signout" onClick={logout} disabled={leaving}><Icon name="logout" />{leaving ? 'Signing out…' : 'Sign out'}</button>
      </aside>
      <main className="dashboard">
        <div className="content">
          <div className="row apart heading">
            <h1>{title}</h1>
            <div className="row">
              {!resource && health && <small>Updated {new Date(health.metrics.timestamp).toLocaleTimeString()}</small>}
              <button className="secondary" disabled={busy} onClick={refresh} aria-label="Refresh data">
                <Icon name="refresh" className={busy ? 'spin' : ''} size={17} /><span>Refresh</span>
              </button>
            </div>
          </div>
          {error && <div className="notice warning row" role="alert"><Icon name="error" />
            <span className="expand">{error}</span>
            <button className="link" onClick={refresh} disabled={busy}>Retry</button></div>}
          {monitoring && <Alerts view={view} browse={browse} data={records} detail={detail} selectRecord={selectRecord}
            summary={summary} busy={busy} session={session} onSession={onSession} onSaved={(message, next) => {
              setSuccess(message)
              poller.current?.refresh()
              browse(next || { ...view })
            }} />}
          {!resource && !health && !settings && busy && <p role="status" className="loading">Loading platform data…</p>}
          {page === 'legal' && <Legal view={view} browse={browse} data={records} detail={detail} selectRecord={selectRecord} busy={busy}
            session={session} onSession={onSession} onSaved={message => { setSuccess(message); browse({ type: view.type }) }} />}
          {isActivity && <Activity key={page} page={page} view={view} browse={browse} data={records} detail={detail} selectRecord={selectRecord} busy={busy} />}
          {resource && !records && busy && <p role="status" className="loading">Loading {title.toLowerCase()}…</p>}
          {resource && records?.pagination && <Pagination view={view} browse={browse} pagination={records.pagination} busy={busy} />}
          {(page === 'overview' || page === 'health') && <Health health={health} detail={page === 'health'} />}
          {settings && page === 'overview' && <Shortcuts settings={settings} />}
          {settings && page === 'features' && <Features flags={settings.flags} onEdit={setChange} />}
          {settings && page === 'maintenance' && <Maintenance schedule={settings.schedule} onEdit={setChange} />}
        </div>
      </main>
      {success && <div className="toast row" role="status"><Icon name="check" />{success}</div>}
      {change && (
        <Dialog onClose={() => setChange(null)}>
          <ChangeForm change={change} onSaved={saved} session={session} onSession={onSession}
            onClose={() => setChange(null)} onReload={() => { setChange(null); load() }} />
        </Dialog>
      )}
      {account && (
        <Dialog onClose={() => setAccount(false)}>
          <h2 id="dialog-title">Administrator</h2>
          <p>Account ID <code>{session.id}</code></p>
          <p>You may need to sign in again before making changes.</p>
          <div className="actions"><button className="primary" disabled={leaving} onClick={logout}>Sign out</button></div>
        </Dialog>
      )}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [message, setMessage] = useState('')
  const [help, setHelp] = useState(false)
  const [restoring, setRestoring] = useState(() => localStorage.getItem('vaani-admin-session') === 'yes')

  const exit = useCallback(reason => {
    localStorage.removeItem('vaani-admin-session')
    document.title = 'Admin console · VaaniTube'
    setSession(null)
    setMessage(reason)
  }, [])

  const enter = useCallback(next => {
    // Only a hint for page reloads. Access tokens stay in memory.
    localStorage.setItem('vaani-admin-session', 'yes')
    setSession(next)
    setMessage('')
  }, [])

  useEffect(() => {
    function signedOut(event) {
      if (event.key === 'vaani-admin-session' && !event.newValue) exit('')
    }
    window.addEventListener('storage', signedOut)
    return () => window.removeEventListener('storage', signedOut)
  }, [exit])

  useEffect(() => {
    if (!restoring) return
    let active = true
    refreshSession().then(next => {
      if (active) enter(next)
    }).catch(err => {
      if (active) exit(err.status === 401 ? 'Your session ended. Please sign in again.' : err.message)
    }).finally(() => {
      if (active) setRestoring(false)
    })
    return () => { active = false }
  }, [restoring, enter, exit])

  if (restoring) return <div className="loading" role="status">Checking your session…</div>
  return (
    <>
      {session ? <Workspace key={session.id} session={session} onSession={enter} onExit={exit} onHelp={() => setHelp(true)} />
        : <SignIn onSuccess={enter} message={message} onHelp={() => setHelp(true)} />}
      {help && (
        <Dialog onClose={() => setHelp(false)}>
          <h2 id="dialog-title">{session ? 'Console help' : 'Sign-in help'}</h2>
          {session ? (
            <>
              <p>Health and settings refresh every 30 seconds while this tab is visible. Request counts reset with the API process.</p>
              <p>Changes need a reason and a password sign-in within the last 15 minutes. If another admin saves first, reload and review the new settings.</p>
            </>
          ) : (
            <>
              <p>Use the email and password for your existing VaaniTube account. Only active administrators can sign in here.</p>
              <p>If you need access or your account is suspended, contact the platform owner. After a role change, sign in again.</p>
            </>
          )}
          <div className="actions"><button className="primary" onClick={() => setHelp(false)}>Got it</button></div>
        </Dialog>
      )}
    </>
  )
}

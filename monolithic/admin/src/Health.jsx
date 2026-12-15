import { Icon } from './Icon'

const names = { mongodb: 'MongoDB', redis: 'Redis', storage: 'Object storage' }
const labels = { mongodb: 'Database', redis: 'Session store', storage: 'Media files' }
const requestTypes = [
  ['publicApi', 'Public API', '#3574f6'],
  ['admin', 'Admin', '#8862d8'],
  ['monitoring', 'Monitoring', '#159b83'],
  ['other', 'Other', '#99a8be'],
]
const outcomes = [
  ['successfulRequests', 'Successful', '2xx', '#3574f6'],
  ['redirects', 'Redirects', '3xx', '#31bb9b'],
  ['clientErrors', 'Client errors', '4xx', '#f6ac36'],
  ['serverErrors', 'Server errors', '5xx', '#ed6474'],
]

function count(value) {
  return value < 10000 ? value.toLocaleString() : value.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 })
}

function duration(seconds) {
  if (seconds < 60) return seconds + 's'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm ' + seconds % 60 + 's'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ' + Math.floor(seconds / 60) % 60 + 'm'
  return Math.floor(seconds / 86400) + 'd ' + Math.floor(seconds / 3600) % 24 + 'h'
}

function Stats({ metrics }) {
  const cards = [
    ['traffic', 'Total requests', count(metrics.totalRequests), '', 'blue'],
    ['timer', 'Avg. response', metrics.averageResponseTimeMs, 'ms', 'purple'],
    ['error', 'Server error rate', metrics.serverErrorRate, '%', 'orange'],
    ['clock', 'API uptime', duration(metrics.uptimeSeconds), '', 'green'],
  ]
  return (
    <div className="stats">
      {cards.map(([icon, title, value, unit, color]) => (
        <div className="card stat" key={title}>
          <div className="row"><span className={'tile ' + color}><Icon name={icon} /></span>{title}</div>
          <strong>{value}<small>{unit}</small></strong>
        </div>
      ))}
    </div>
  )
}

function RequestTypes({ counts }) {
  if (!counts) return null
  return (
    <section className="card request-types">
      <div className="row apart">
        <h2>Requests by type</h2>
        <small>Other includes OPTIONS and paths outside the API and health routes.</small>
      </div>
      <div className="request-bar" aria-hidden="true">
        {requestTypes.map(([key, , color]) => (
          <i key={key} style={{ flexGrow: counts[key], background: color }} />
        ))}
      </div>
      <div className="request-counts">
        {requestTypes.map(([key, label, color]) => (
          <div key={key} className="row">
            <i style={{ background: color }} />{label}
            <b title={counts[key].toLocaleString()}>{count(counts[key])}</b>
          </div>
        ))}
      </div>
    </section>
  )
}

function Outcomes({ metrics }) {
  const total = metrics.completedRequests
  const slices = total ? outcomes.map(([key, , , color], index) => {
    const start = outcomes.slice(0, index).reduce((sum, [k]) => sum + metrics[k], 0)
    return color + ' ' + start / total * 100 + '% ' + (start + metrics[key]) / total * 100 + '%'
  }) : []
  return (
    <section className="card">
      <h2>Request breakdown</h2>
      <div className="distribution">
        <div className="donut" style={{ background: total ? 'conic-gradient(' + slices.join(',') + ')' : undefined }}>
          <div><strong title={total.toLocaleString()}>{count(total)}</strong><span>Completed</span></div>
        </div>
        <div className="legend">
          {outcomes.map(([key, label, code, color]) => (
            <div className="row" key={key}>
              <i style={{ background: color }} />{label}<small>{code}</small>
              <b title={metrics[key].toLocaleString()}>{count(metrics[key])}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Services({ health, detail }) {
  return (
    <section className="card services">
      <div className="row apart">
        <h2>Service health</h2>
        {!detail && <a className="link" href="#health">View details <Icon name="arrow" size={16} /></a>}
      </div>
      {health.dependencies.map(dep => {
        const stats = health.metrics.dependencyProbes[dep.name]
        const ok = dep.status === 'healthy'
        return (
          <div className="service" key={dep.name}>
            <div className="row">
              <span className={'tile ' + ({ mongodb: 'green', redis: 'red' }[dep.name] || 'blue')}>
                <Icon name={dep.name} size={23} />
              </span>
              <div className="service-title"><b>{names[dep.name] || dep.name}</b><small>{labels[dep.name]}</small></div>
              <span className="latency">{ok ? dep.latencyMs + ' ms' : '—'}</span>
              <span className={'pill ' + (ok ? 'green' : 'red')}>{ok ? 'Healthy' : 'Unavailable'}</span>
            </div>
            {detail && stats && (
              <div className="probe">
                <span>Last check <b>{new Date(dep.checkedAt).toLocaleTimeString()}</b></span>
                <span>Passed <b>{stats.successes.toLocaleString()}</b></span>
                <span>Failed <b>{stats.failures.toLocaleString()}</b></span>
                <span>Recoveries <b>{stats.recoveries}</b></span>
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}

function Details({ title, items }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <dl>
        {items.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value.toLocaleString()}</dd></div>)}
      </dl>
    </section>
  )
}

export default function Health({ health, detail }) {
  if (!health) return null
  const { metrics, system: { process, host } } = health
  const ok = health.ready && health.dependencies.every(dep => dep.status === 'healthy')
  return (
    <>
      <section className={'summary row ' + (ok ? 'normal' : 'degraded')}>
        <span className={'tile ' + (ok ? 'green' : 'orange')}><Icon name={ok ? 'check' : 'error'} size={23} /></span>
        <div>
          <h2>{ok ? 'All systems operational' : 'Some services are unavailable'}</h2>
          <p>{health.dependencies.filter(d => d.status === 'healthy').length} of {health.dependencies.length} services healthy
            <span className="bullet">·</span>API {health.ready ? 'ready' : 'unavailable'}</p>
        </div>
        {!detail && <a className="link" href="#health">System health <Icon name="next" size={17} /></a>}
        <svg viewBox="0 0 350 85" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M0 46h57l8-9 12 18 20-46 17 68 14-31h40l7-13 9 23 12-40 10 30h40l6-7 8 14 13-22 8 15h70" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </section>
      <Stats metrics={metrics} />
      <RequestTypes counts={metrics.requestsByType} />
      {detail ? (
        <>
          <Services health={health} detail />
          <div className="pair">
            <Details title="API traffic" items={[
              ['In progress', metrics.activeRequests], ['Peak response', metrics.maximumDurationMs.toFixed(1) + ' ms'],
              ['Rate limited', metrics.rateLimited], ['Aborted', metrics.abortedRequests],
              ['Dependency rejections', metrics.dependencyRejectedRequests], ['Disabled feature requests', metrics.featureDisabledRequests],
            ]} />
            <Details title="Runtime" items={[
              ['Node.js', process.nodeVersion], ['Host', host.platform + ' · ' + host.cpuCount + ' CPUs'],
              ['Process ID', process.pid], ['Resident memory', process.memory.rssMB + ' MB'],
              ['Heap used', process.memory.heapUsedMB + ' / ' + process.memory.heapTotalMB + ' MB'],
              ['Host memory available', host.freeMemoryMB.toLocaleString() + ' MB'],
            ]} />
          </div>
        </>
      ) : (
        <div className="pair"><Outcomes metrics={metrics} /><Services health={health} /></div>
      )}
      <small className="scope">Metrics cover the current API process since its last restart.</small>
    </>
  )
}

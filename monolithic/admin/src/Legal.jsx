import { useState } from 'react'
import { legalUrl, restoreLegal, saveSetting } from './api'
import { SignInForm } from './SignIn'
import { Dialog } from './Controls'
import { Icon } from './Icon'

const types = { terms: 'Terms of Service', privacy: 'Privacy Notice' }

function DocumentText({ title, content, version }) {
  return (
    <article className="legal-text" tabIndex={0} aria-label="Document preview">
      <small>VaaniTube / {version}</small>
      <h3>{title}</h3>
      {content.split(/\r?\n/).filter(Boolean).map((line, index) =>
        /^\d+\. /.test(line) ? <h4 key={index}>{line}</h4> : <p key={index}>{line}</p>
      )}
    </article>
  )
}

function PublishForm({ type, source, expectedVersion, restore, session, onSession, onClose, onSaved, onReload }) {
  const [title, setTitle] = useState(source?.title || types[type])
  const [content, setContent] = useState(source?.content || '')
  const [version, setVersion] = useState('')
  const [reason, setReason] = useState('')
  const [review, setReview] = useState(false)
  const [verify, setVerify] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (saving || conflict) return
    setError('')
    if (!title.trim() || !content.trim()) return setError('Enter a title and the full document text.')
    if (!version.trim() || version.trim() === expectedVersion || version.trim() === source?.version) {
      return setError('Choose a new, unused version number or label.')
    }
    if (reason.trim().length < 5) return setError('Enter a reason with at least 5 characters.')
    const body = { expectedVersion, version: version.trim(), reason: reason.trim() }
    if (!restore) {
      body.title = title.trim()
      body.content = content.trim()
    }
    if (new TextEncoder().encode(JSON.stringify(body)).length > 32768) {
      return setError('This update exceeds the 32 KB API limit. Shorten the text before publishing.')
    }
    if (!review) return setReview(true)

    setSaving(true)
    try {
      if (restore) await restoreLegal(session.token, type, source._id, body)
      else await saveSetting(session.token, 'legal/' + type, body)
      onSaved(types[type] + ' published · ' + body.version)
    } catch (err) {
      if (err.status === 401) setVerify(true)
      else if (err.code === 'VERSION_CONFLICT') setConflict(true)
      else {
        setReview(false)
        setError(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog wide={!verify} busy={saving} onClose={onClose}>
      <h2 id="dialog-title">{verify ? 'Confirm your identity' : review ? 'Review publication' :
        restore ? 'Restore ' + source.version : 'Publish ' + types[type]}</h2>
      {verify ? <SignInForm message="Sign in again, then confirm the publication." onSuccess={next => {
        onSession(next)
        setVerify(false)
      }} /> : (
        <form className="change-form" onSubmit={submit}>
          {review ? <>
            <p>{types[type]} · {expectedVersion ? 'Replacing ' + expectedVersion : 'First publication'}</p>
            <DocumentText title={title.trim()} content={content.trim()} version={version.trim()} />
            <p className="review-reason"><b>Reason</b> {reason.trim()}</p>
            <p className="notice">Publishing makes this version public immediately. Earlier versions stay in the history.</p>
          </> : <>
            {restore && <p className="notice">The server will copy the title and text from {source.version} into a new version. The current version is {expectedVersion}.</p>}
            <div className="publication-fields">
              <label>Title<input value={title} onChange={e => setTitle(e.target.value)} disabled={restore} maxLength={200} required /></label>
              <label>New version<input value={version} onChange={e => setVersion(e.target.value)} maxLength={64} required placeholder="e.g. 2026-12-17" /></label>
            </div>
            {!restore && <label>Document text
              <textarea className="document-input" rows={10} value={content} onChange={e => setContent(e.target.value)} required placeholder="Enter the complete text" />
              <small>Start a heading with a number and a period, for example “1. Introduction”.</small>
            </label>}
            <label>Reason for change<textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} required minLength={5} maxLength={500}
              placeholder="What changed and why?" /></label>
          </>}
          {error && <p role="alert" className="notice warning">{error}</p>}
          {conflict && <p role="alert" className="notice warning">Another admin published a version while you were editing. Copy any text you need before reloading.</p>}
          <div className="actions">
            <button className="secondary" type="button" disabled={saving} onClick={review ? () => setReview(false) : onClose}>
              {review ? 'Back to edit' : 'Cancel'}
            </button>
            {conflict ? <button className="primary" type="button" onClick={onReload}>Reload live version</button> :
              <button className="primary" disabled={saving}>{saving ? 'Publishing…' : review ? 'Publish now' : 'Review version'}</button>}
          </div>
        </form>
      )}
    </Dialog>
  )
}

export default function Legal({ view, browse, data, detail, selectRecord, busy, session, onSession, onSaved }) {
  const type = view.type || 'terms'
  const current = data?.current
  const [edit, setEdit] = useState(null)
  function openEditor(source, restore = false) {
    setEdit({ source, restore, expectedVersion: current?.version ?? null })
  }
  function reload() {
    setEdit(null)
    browse({ type })
  }
  return (
    <>
      <div className="row legal-tabs" role="group" aria-label="Document type">
        {Object.entries(types).map(([key, title]) => (
          <button key={key} aria-pressed={type === key} onClick={() => browse({ type: key })}>{title}</button>
        ))}
      </div>
      {data && <>
        <section className="card document-card">
          <div className="row document-header">
            <span className="tile blue"><Icon name="legal" /></span>
            <div className="expand">
              <h2>{current?.title || types[type]}</h2>
              {current && <small>Version {current.version}{current.restoredFrom && ' · Restored from ' + current.restoredFrom}
                <time dateTime={current.publishedAt}>Published {new Date(current.publishedAt).toLocaleString()}</time>
              </small>}
            </div>
            <span className={'pill ' + (current ? 'green' : 'gray')}>{current ? 'Live' : 'Unpublished'}</span>
          </div>
          {current ? <DocumentText {...current} /> :
            <p className="notice">Publish both documents to make the current versions available at signup.</p>}
          <div className="row legal-actions">
            {current && <a className="link" target="_blank" rel="noreferrer"
              href={legalUrl + '/' + type + '?version=' + encodeURIComponent(current.version)}>
              View public page <Icon name="external" size={16} />
            </a>}
            <button className="primary" disabled={busy} onClick={() => openEditor(current)}>
              <Icon name={current ? 'edit' : 'plus'} size={17} />{current ? 'Edit as new version' : 'Create first version'}
            </button>
          </div>
        </section>
        <section className="card record-list">
          <div className="row apart list-title"><h2>Version history</h2><Icon name="audit" /></div>
          {!data.versions.length && <p className="history-empty">Earlier versions will appear here after the next publication.</p>}
          {data.versions.map(item => (
            <button key={item._id} className="record row" disabled={busy} onClick={() => selectRecord(item._id)}>
              <span className="tile gray"><Icon name="legal" /></span>
              <span className="record-text expand">
                <b>Version {item.version}</b>
                <small>{item.title}{item.restoredFrom && ' · Restored from ' + item.restoredFrom}</small>
              </span>
              <time dateTime={item.publishedAt}>{new Date(item.publishedAt).toLocaleString()}</time>
              <Icon name="next" size={17} />
            </button>
          ))}
        </section>
      </>}
      {detail && data && !edit && <Dialog wide onClose={() => selectRecord(null)}>
        <h2 id="dialog-title">Version {detail.version}</h2>
        <DocumentText {...detail} />
        <div className="actions">
          <button className="secondary" onClick={() => selectRecord(null)}>Back</button>
          <button className="primary" onClick={() => openEditor(detail, true)}>Restore as new version</button>
        </div>
      </Dialog>}
      {edit && <PublishForm {...edit} type={type} session={session} onSession={onSession} onClose={() => setEdit(null)}
        onReload={reload} onSaved={message => { setEdit(null); onSaved(message) }} />}
    </>
  )
}

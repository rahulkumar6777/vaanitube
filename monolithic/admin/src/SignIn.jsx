import { useState } from 'react'
import { Brand, Icon } from './Icon'
import { legalUrl, signIn } from './api'

export function SignInForm({ onSuccess, message }) {
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      onSuccess(await signIn({ email: form.get('email').trim(), password: form.get('password') }))
    } catch (err) {
      setError(err.status === 401 ? 'Check your email and password and try again.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="sign-form" onSubmit={submit}>
      {(error || message) && <p role="alert" className="notice warning">{error || message}</p>}
      <label>
        Email address
        <span className="input-icon">
          <Icon name="mail" />
          <input type="email" name="email" autoComplete="username" placeholder="you@example.com" maxLength={254} required />
        </span>
      </label>
      <label>
        Password
        <span className="input-icon">
          <Icon name="lock" />
          <input type={show ? 'text' : 'password'} name="password" placeholder="Enter your password"
            autoComplete="current-password" maxLength={64} required />
          <button className="icon-button" type="button" aria-label={show ? 'Hide password' : 'Show password'}
            onClick={() => setShow(!show)}><Icon name={show ? 'hidden' : 'eye'} /></button>
        </span>
      </label>
      <button className="primary" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'} <Icon name={busy ? 'refresh' : 'arrow'} className={busy ? 'spin' : ''} />
      </button>
    </form>
  )
}

export default function SignIn({ onSuccess, message, onHelp }) {
  return (
    <main className="entry">
      <section className="entry-card">
        <div className="art">
          <Brand />
          <img className="artwork" alt="" src="/console.svg" />
          <div className="art-label">Admin console</div>
        </div>
        <div className="entry-content">
          <span className="shield"><Icon name="shield" size={29} /></span>
          <h1>Sign in</h1>
          <p>Use your VaaniTube administrator account.</p>
          <SignInForm onSuccess={onSuccess} message={message} />
          <button className="link" onClick={onHelp}>Need help signing in?</button>
        </div>
      </section>
      <footer>
        <span>© {new Date().getFullYear()} VaaniTube</span>
        <a target="_blank" rel="noreferrer" href={legalUrl + '/privacy'}>Privacy</a>
        <a target="_blank" rel="noreferrer" href={legalUrl + '/terms'}>Terms</a>
      </footer>
    </main>
  )
}

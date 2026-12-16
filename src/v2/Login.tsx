import { useState } from 'react'
import { Navigate, useNavigate, Link } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { useSession } from '../state/session'
import { Logo } from './V2Layout'
import './v2.css'

/** Just a login: email + password. A known email signs in, a new one creates the account. */
export function V2Login() {
  const navigate = useNavigate()
  const { status, setSignIn, authenticate, addPerson, setProxyChoice, completeOnboarding } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (status === 'authenticated') return <Navigate to="/v2/patients" replace />

  const emailOk = /\S+@\S+\.\S+/.test(email.trim())
  const passOk = password.length >= 8

  const submit = async () => {
    setTouched(true)
    if (!emailOk || !passOk || busy) return
    setBusy(true)
    setError(null)
    try {
      const { token, userId, isNew } = await api.passwordLogin(email.trim(), password)
      setSignIn('email', email.trim().toLowerCase())
      authenticate(userId, token)
      const me = await api.me().catch(() => null)
      const persons = me?.persons ?? []
      persons.forEach(addPerson)
      if (persons[0]?.proxyChoice) setProxyChoice(persons[0].proxyChoice)
      if (persons.length > 0) completeOnboarding()
      navigate(persons.length > 0 ? '/v2/patients' : '/v2/patients/new', { replace: true, state: { welcome: isNew ? 'new' : 'back' } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server. Check your connection and try again.')
      setBusy(false)
    }
  }

  return (
    <div className="v2">
      <main className="v2-main" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div className="stack" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Logo size={56} /></div>
          <h1>HealthKeeper</h1>
        </div>
        <form className="stack" style={{ marginTop: 28 }} onSubmit={(e) => { e.preventDefault(); void submit() }} noValidate>
          <div>
            <label className="lbl" htmlFor="v2e">Email</label>
            <input id="v2e" className={`inp ${touched && !emailOk ? 'bad' : ''}`} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={touched && !emailOk} />
            {touched && !emailOk && <p className="err" role="alert">Enter a valid email address, like name@example.com.</p>}
          </div>
          <div>
            <label className="lbl" htmlFor="v2p">Password</label>
            <input id="v2p" className={`inp ${touched && !passOk ? 'bad' : ''}`} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={touched && !passOk} />
            {touched && !passOk && <p className="err" role="alert">Use at least 8 characters.</p>}
          </div>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn full" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Continue'}</button>
          <div style={{ textAlign: 'center' }}><Link className="lnk" style={{ display: 'inline-flex', alignItems: 'center' }} to="/onboarding/sign-in">Forgot password?</Link></div>
        </form>
      </main>
    </div>
  )
}

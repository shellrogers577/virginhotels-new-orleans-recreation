import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { getReturnTo, withReturnTo } from '../authNavigation.js'

export default function AccountRecovery({ mode }) {
  const { requestPasswordReset, resetPassword, verifyEmail } = useAuth()
  const location = useLocation()
  const query = new URLSearchParams(location.search)
  const token = query.get('token') || ''
  const returnTo = getReturnTo(location)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [recoveryUrl, setRecoveryUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const verifiedToken = useRef('')

  useEffect(() => {
    if (mode !== 'verify' || !token || verifiedToken.current === token) return
    verifiedToken.current = token
    setBusy(true)
    verifyEmail(token)
      .then(() => setMessage('Your email is verified. Your account is ready to use.'))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setBusy(false))
  }, [mode, token, verifyEmail])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (mode === 'reset') {
      if (password.length < 8) {
        setError('Use a password with at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Your passwords do not match.')
        return
      }
    }

    setBusy(true)
    try {
      const result = mode === 'forgot'
        ? await requestPasswordReset(email, returnTo)
        : await resetPassword(token, password)
      setMessage(result.message)
      setRecoveryUrl(result.verificationUrl || result.resetUrl || '')
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const titles = {
    forgot: ['RESET YOUR PASSWORD', 'Forgot your password?', 'Enter your account email and we’ll send password reset instructions.'],
    reset: ['SECURE YOUR ACCOUNT', 'Choose a new password.', 'Use at least 8 characters for your new password.'],
    verify: ['VERIFY YOUR EMAIL', 'Confirming your email.', 'This verification link can only be used once.'],
  }
  const [eyebrow, title, intro] = titles[mode]

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="section-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="auth-intro">{intro}</p>
        {mode !== 'verify' && (
          <form className="auth-form" onSubmit={submit} noValidate>
            {mode === 'forgot' ? (
              <label>Email address
                <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </label>
            ) : (
              <>
                <label>New password
                  <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
                </label>
                <label>Confirm new password
                  <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                </label>
              </>
            )}
            {error && <p className="form-message form-error" role="alert">{error}</p>}
            {message && <p className="form-message form-success" role="status">{message}</p>}
            {recoveryUrl && <a className="form-message form-success" href={recoveryUrl}>{mode === 'forgot' ? 'Open password reset link' : 'Verify my email now'}</a>}
            <button type="submit" className="button button-red auth-submit" disabled={busy || (mode === 'reset' && !token)}>
              {busy ? 'PLEASE WAIT…' : mode === 'forgot' ? 'SEND RESET LINK' : 'UPDATE PASSWORD'}
            </button>
          </form>
        )}
        {mode === 'verify' && (
          <>
            {busy && <p className="form-message" role="status">Verifying your email…</p>}
            {error && <p className="form-message form-error" role="alert">{error}</p>}
            {message && <p className="form-message form-success" role="status">{message}</p>}
            {!token && <p className="form-message form-error" role="alert">This verification link is missing its token.</p>}
            {message && <Link className="button button-red auth-submit" to={returnTo}>CONTINUE</Link>}
          </>
        )}
        {mode === 'reset' && !token && <p className="form-message form-error" role="alert">This password reset link is missing its token.</p>}
        <p className="auth-switch"><Link to={withReturnTo('/login', returnTo)}>Back to sign in</Link></p>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { getReturnTo, withReturnTo } from '../authNavigation.js'

export default function Login() {
  const { login, resendVerification } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const returnTo = getReturnTo(location)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [verificationUrl, setVerificationUrl] = useState('')
  const [verificationRequired, setVerificationRequired] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setVerificationRequired(false)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setBusy(true)
    try {
      await login(email, password, remember)
      navigate(returnTo, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
      setVerificationRequired(requestError.code === 'EMAIL_NOT_VERIFIED')
    } finally {
      setBusy(false)
    }
  }

  async function resendEmail() {
    setError('')
    setNotice('')
    try {
      const result = await resendVerification(email)
      setNotice(result.message)
      setVerificationUrl(result.verificationUrl || '')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="section-eyebrow">WELCOME BACK</span>
        <h1>Sign in</h1>
        <p className="auth-intro">Sign in to manage your account and reservation requests.</p>
        <form className="auth-form" onSubmit={submit} noValidate>
          <label>Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label>Password
            <span className="password-input">
              <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button type="button" className="show-password" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </span>
          </label>
          <div className="auth-options">
            <label className="checkbox-label"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember me</label>
            <Link to={withReturnTo('/forgot-password', returnTo)}>Forgot password?</Link>
          </div>
          {error && <p className="form-message form-error" role="alert">{error}</p>}
          {notice && <p className="form-message form-success" role="status">{notice}</p>}
          {verificationUrl && <a className="form-message form-success" href={verificationUrl}>Verify my email now</a>}
          {verificationRequired && (
            <button type="button" className="text-button" onClick={resendEmail}>Resend verification email</button>
          )}
          <button type="submit" className="button button-red auth-submit" disabled={busy}>
            {busy ? 'SIGNING IN…' : 'SIGN IN'}
          </button>
        </form>
        <p className="auth-switch">New around here? <Link to={withReturnTo('/signup', returnTo)}>Create an account</Link></p>
      </div>
    </section>
  )
}

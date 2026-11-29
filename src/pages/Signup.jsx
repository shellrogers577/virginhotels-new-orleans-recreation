import { useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { getReturnTo, withReturnTo } from '../authNavigation.js'

export default function Signup() {
  const { register } = useAuth()
  const location = useLocation()
  const returnTo = getReturnTo(location)
  const [values, setValues] = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [verificationUrl, setVerificationUrl] = useState('')
  const [busy, setBusy] = useState(false)

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!values.firstName.trim() || !values.lastName.trim() || !values.phone.trim()) {
      setError('Complete your name and phone number.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setError('Enter a valid email address.')
      return
    }
    if (values.password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }
    if (values.password !== values.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    if (!values.terms) {
      setError('Accept the terms to continue.')
      return
    }

    setBusy(true)
    try {
      const result = await register({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        password: values.password,
        returnTo,
      })
      setNotice(result.message)
      setVerificationUrl(result.verificationUrl || '')
      setValues((current) => ({ ...current, password: '', confirmPassword: '' }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card auth-card-wide">
        <span className="section-eyebrow">A LITTLE MORE YOU</span>
        <h1>Create an account</h1>
        <p className="auth-intro">Create your account to manage reservation requests and stay details.</p>
        <form className="auth-form signup-form" onSubmit={submit} noValidate>
          <label>First name
            <input type="text" autoComplete="given-name" value={values.firstName} onChange={(event) => update('firstName', event.target.value)} required />
          </label>
          <label>Last name
            <input type="text" autoComplete="family-name" value={values.lastName} onChange={(event) => update('lastName', event.target.value)} required />
          </label>
          <label>Email address
            <input type="email" autoComplete="email" value={values.email} onChange={(event) => update('email', event.target.value)} required />
          </label>
          <label>Phone number
            <input type="tel" autoComplete="tel" value={values.phone} onChange={(event) => update('phone', event.target.value)} required />
          </label>
          <label>Password
            <span className="password-input">
              <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={values.password} onChange={(event) => update('password', event.target.value)} required minLength={8} />
              <button type="button" className="show-password" onClick={() => setShowPassword((show) => !show)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </span>
          </label>
          <label>Confirm password
            <input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={values.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} required />
          </label>
          <label className="checkbox-label terms-checkbox">
            <input type="checkbox" checked={values.terms} onChange={(event) => update('terms', event.target.checked)} />
            I agree to the <Link to="/terms-and-conditions">terms and conditions</Link>.
          </label>
          {error && <p className="form-message form-error" role="alert">{error}</p>}
          {notice && <p className="form-message form-success" role="status">{notice}</p>}
          {verificationUrl && <a className="form-message form-success" href={verificationUrl}>Verify my email now</a>}
          <button type="submit" className="button button-red auth-submit" disabled={busy}>
            {busy ? 'CREATING ACCOUNT…' : 'CREATE ACCOUNT'}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to={withReturnTo('/login', returnTo)}>Sign in</Link></p>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { apiRequest } from '../api.js'
import { withReturnTo } from '../authNavigation.js'

export default function PaymentAdminVerification() {
  const location = useLocation()
  const token = new URLSearchParams(location.search).get('token') || ''
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function verifyEmail() {
    setBusy(true)
    setError('')
    try {
      const result = await apiRequest('/auth/verify-payment-admin', {
        method: 'POST',
        body: { token },
      })
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="section-eyebrow">STAFF ACCESS</span>
        <h1>{message ? 'Email verified.' : 'Verify staff email.'}</h1>
        {!token && <p className="form-message form-error" role="alert">This verification link is missing its token.</p>}
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        {message && <p className="form-message form-success" role="status">{message}</p>}
        {token && !message && <p className="auth-intro">Confirm below to finish verifying staff access.</p>}
        {token && !message && (
          <button className="button button-red auth-submit" type="button" disabled={busy} onClick={verifyEmail}>
            {busy ? 'VERIFYING…' : 'CONFIRM STAFF ACCESS'}
          </button>
        )}
        {message && <Link className="button button-red auth-submit" to={withReturnTo('/login', '/admin/payments')}>SIGN IN TO CONTINUE</Link>}
      </div>
    </section>
  )
}

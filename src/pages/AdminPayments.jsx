import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { apiRequest } from '../api.js'

const roomNames = {
  'chamber-king': 'Chamber King',
  'chamber-double': 'Chamber Double',
  'grand-chamber-suite': 'Grand Chamber Suite',
}

function displayDate(value) {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
}

export default function AdminPayments() {
  const { user } = useAuth()
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState('')

  const loadReservations = useCallback(async () => {
    if (!user.isPaymentAdmin) return
    setError('')
    try {
      const result = await apiRequest('/reservations/admin')
      setReservations(result.reservations)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [user.isPaymentAdmin])

  useEffect(() => {
    if (!user.isPaymentAdmin) return
    let active = true
    apiRequest('/reservations/admin')
      .then(({ reservations: current }) => {
        if (active) setReservations(current)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [user.isPaymentAdmin])

  async function recordOfflinePayment(reservation) {
    const guestName = reservation.guest
      ? `${reservation.guest.firstName} ${reservation.guest.lastName}`
      : 'this reservation'
    const confirmed = window.confirm(
      `Confirm you have actually received $${reservation.estimatedTotal} from ${guestName} for this reservation?`,
    )
    if (!confirmed) return

    setUpdating(reservation.id)
    setError('')
    try {
      const result = await apiRequest(`/reservations/${encodeURIComponent(reservation.id)}/payment`, {
        method: 'PATCH',
        body: { action: 'record-offline-payment', confirmReceived: true },
      })
      setReservations((items) => items.map((item) => item.id === reservation.id ? {
        ...item,
        ...result.reservation,
      } : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  if (!user.isPaymentAdmin && !user.canVerifyPaymentAdminEmail) return <Navigate to="/my-account" replace />

  if (!user.isPaymentAdmin) {
    return (
      <PaymentAdminEmailVerification />
    )
  }

  return (
    <section className="account-page">
      <div className="account-heading">
        <span className="section-eyebrow">STAFF TOOLS</span>
        <h1>Reservation payments</h1>
        <p>Record an offline payment only after you have actually received it. This does not charge a card.</p>
      </div>
      <div className="account-reservations">
        <div className="account-section-heading">
          <h2>Reservation requests</h2>
          <button className="text-button" type="button" onClick={loadReservations}>REFRESH</button>
        </div>
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        {loading ? <p role="status">Loading reservation requests…</p> : reservations.length === 0 ? (
          <p>No reservation requests found.</p>
        ) : (
          <div className="account-reservation-list">
            {reservations.map((reservation) => (
              <article className="account-reservation" key={reservation.id}>
                <div>
                  <h3>{roomNames[reservation.roomId] || 'Room'}</h3>
                  <p>{reservation.guest
                    ? `${reservation.guest.firstName} ${reservation.guest.lastName} · ${reservation.guest.email}`
                    : 'Guest account unavailable'}</p>
                  <p>{displayDate(reservation.checkIn)} – {displayDate(reservation.checkOut)}</p>
                  <p>Request {reservation.id} · ${reservation.estimatedTotal} estimated</p>
                  <span className="reservation-status">
                    {reservation.status === 'cancelled'
                      ? 'CANCELLED'
                      : reservation.paymentStatus === 'paid' ? 'PAID OFFLINE' : 'AWAITING PAYMENT'}
                  </span>
                  {reservation.paidAt && <p>Recorded {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(reservation.paidAt))}</p>}
                  {reservation.paymentRecordedBy && <p>Recorded by {reservation.paymentRecordedBy}</p>}
                </div>
                {reservation.status === 'requested' && reservation.paymentStatus !== 'paid' && (
                  <button
                    className="button button-red"
                    type="button"
                    disabled={updating === reservation.id}
                    onClick={() => recordOfflinePayment(reservation)}
                  >
                    {updating === reservation.id ? 'RECORDING…' : 'RECORD OFFLINE PAYMENT'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function PaymentAdminEmailVerification() {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function sendVerification() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const result = await apiRequest('/auth/request-payment-admin-verification', {
        method: 'POST',
        body: {},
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
        <h1>Verify your email.</h1>
        <p className="auth-intro">Confirm you control the allowlisted staff email before accessing payment tools.</p>
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        {message && <p className="form-message form-success" role="status">{message}</p>}
        <button className="button button-red auth-submit" type="button" disabled={busy} onClick={sendVerification}>
          {busy ? 'SENDING…' : 'SEND VERIFICATION EMAIL'}
        </button>
      </div>
    </section>
  )
}

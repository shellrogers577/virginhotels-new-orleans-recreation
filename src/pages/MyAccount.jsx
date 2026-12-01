import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { apiRequest } from '../api.js'
import { createPaymentProofEmailLink } from '../paymentProofEmail.js'

const roomNames = {
  'chamber-king': 'Chamber King',
  'chamber-double': 'Chamber Double',
  'grand-chamber-suite': 'Grand Chamber Suite',
}

function displayDate(value) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
}

export default function MyAccount() {
  const { user } = useAuth()
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/reservations')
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
  }, [])

  async function cancelReservation(id) {
    setUpdating(id)
    setError('')
    try {
      const result = await apiRequest(`/reservations/${id}`, {
        method: 'PATCH',
        body: { action: 'cancel' },
      })
      setReservations((items) => items.map((item) => item.id === id ? result.reservation : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdating('')
    }
  }

  return (
    <section className="account-page">
      <div className="account-heading">
        <span className="section-eyebrow">YOUR ACCOUNT</span>
        <h1>Welcome, {user.firstName}.</h1>
        <p>{user.email} · {user.phone}</p>
        <p>Need help? <a href="tel:3032574241">Call 303-257-4241</a></p>
        {(user.isPaymentAdmin || user.canVerifyPaymentAdminAccessCode) && (
          <Link className="text-button" to="/admin/payments">
            {user.isPaymentAdmin ? 'MANAGE PAYMENTS' : 'VERIFY STAFF ACCESS'}
          </Link>
        )}
      </div>
      <div className="account-reservations">
        <div className="account-section-heading">
          <h2>Your reservation requests</h2>
          <Link className="button button-red" to="/new-orleans/reservations/">MAKE A REQUEST</Link>
        </div>
        {error && <p className="form-message form-error" role="alert">{error}</p>}
        {loading ? <p role="status">Loading your reservation requests…</p> : reservations.length === 0 ? (
          <p>You don’t have any reservation requests yet.</p>
        ) : (
          <div className="account-reservation-list">
            {reservations.map((reservation) => (
              <article className="account-reservation" key={reservation.id}>
                <div>
                  <h3>{roomNames[reservation.roomId] || 'Room'}</h3>
                  <p>{displayDate(reservation.checkIn)} – {displayDate(reservation.checkOut)}</p>
                  <p>{reservation.rooms} {reservation.rooms === 1 ? 'room' : 'rooms'} · Estimated total ${reservation.estimatedTotal}</p>
                  <span className={`reservation-status ${reservation.status === 'cancelled' ? 'status-cancelled' : 'status-requested'}`}>
                    {reservation.status === 'cancelled'
                      ? 'CANCELLED'
                      : reservation.paymentStatus === 'paid'
                        ? (reservation.paymentMethod === 'offline' ? 'PAID OFFLINE' : 'PAID')
                        : 'AWAITING PAYMENT'}
                  </span>
                  {reservation.status !== 'cancelled' && reservation.paymentStatus !== 'paid' && <p>Payment has not been taken.</p>}
                </div>
                <div>
                  {reservation.status !== 'cancelled' && reservation.paymentStatus !== 'paid' && (
                    <a className="text-button" href={createPaymentProofEmailLink(reservation, user)}>EMAIL PAYMENT PROOF</a>
                  )}
                  {reservation.status === 'requested' && (
                    <button
                      className="text-button"
                      type="button"
                      disabled={updating === reservation.id}
                      onClick={() => cancelReservation(reservation.id)}
                    >
                      {updating === reservation.id ? 'CANCELLING…' : 'CANCEL REQUEST'}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'
import { apiRequest } from '../api.js'
import { withReturnTo } from '../authNavigation.js'
import { createPaymentProofEmailLink } from '../paymentProofEmail.js'

const roomNames = {
  'chamber-king': 'Chamber King',
  'chamber-double': 'Chamber Double',
  'grand-chamber-suite': 'Grand Chamber Suite',
}

function formatDate(value, options = { month: 'long', day: 'numeric', year: 'numeric' }) {
  if (!value) return 'Date not selected'
  return new Intl.DateTimeFormat('en-US', options).format(new Date(`${value}T12:00:00`))
}

export default function BookingConfirmation() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const [reservation, setReservation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const booking = useMemo(() => {
    const roomId = params.get('room') || 'chamber-king'
    const checkIn = params.get('checkIn') || ''
    const checkOut = params.get('checkOut') || ''
    const rooms = Number(params.get('rooms') || 1)
    const adults = Number(params.get('adults') || 2)
    const children = Number(params.get('children') || 0)
    const nights = checkIn && checkOut
      ? Math.max(1, Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000))
      : 1
    const rates = { 'chamber-king': 229, 'chamber-double': 249, 'grand-chamber-suite': 359 }
    return {
      roomId,
      room: roomNames[roomId] || roomNames['chamber-king'],
      checkIn,
      checkOut,
      rooms,
      adults,
      children,
      nights,
      estimatedTotal: (rates[roomId] || rates['chamber-king']) * nights * rooms,
    }
  }, [params])

  const reservationId = params.get('reservationId')

  useEffect(() => {
    if (loading || !user || !reservationId) return
    let active = true
    apiRequest(`/reservations/${encodeURIComponent(reservationId)}`)
      .then(({ reservation: current }) => {
        if (active) setReservation(current)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => { active = false }
  }, [loading, user, reservationId])

  async function submitReservation() {
    setBusy(true)
    setError('')
    try {
      const result = await apiRequest('/reservations', {
        method: 'POST',
        body: {
          roomId: booking.roomId,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          adults: booking.adults,
          children: booking.children,
          rooms: booking.rooms,
        },
      })
      setReservation(result.reservation)
      const nextParams = new URLSearchParams(params)
      nextParams.set('reservationId', result.reservation.id)
      setParams(nextParams, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const returnTo = `${location.pathname}${location.search}`

  return (
    <section className="confirmation-page">
      {reservation && <div className="confirmation-check" aria-hidden="true">✓</div>}
      <span className="section-eyebrow">{reservation ? 'RESERVATION REQUEST SAVED' : 'REVIEW YOUR STAY'}</span>
      <h1>{reservation ? 'Your request is in.' : 'One last look at your stay.'}</h1>
      <p className="confirmation-lede">
        {reservation
          ? reservation.paymentStatus === 'paid'
            ? `Your reservation request is saved and payment was recorded${reservation.paymentMethod === 'offline' ? ' offline' : ''}. Check with the hotel to confirm availability and stay details.`
            : 'Your reservation request is saved. No payment has been taken; payment processing is not configured, and this is not a confirmed hotel stay.'
          : 'Review your selected room and stay details. Sign in or create an account before submitting your reservation request.'}
      </p>
      <div className="confirmation-card">
        <div className="confirmation-card-head">
          <div>
            <span>{reservation ? 'REQUEST ID' : 'ROOM'}</span>
            <strong>{reservation ? reservation.id : booking.room}</strong>
          </div>
          {reservation && (
            <span className={`reservation-status ${reservation.status === 'cancelled' ? 'status-cancelled' : 'status-requested'}`}>
              {reservation.status === 'cancelled' ? 'CANCELLED' : reservation.paymentStatus === 'paid' ? (reservation.paymentMethod === 'offline' ? 'PAID OFFLINE' : 'PAID') : 'AWAITING PAYMENT'}
            </span>
          )}
        </div>
        <dl>
          <div><dt>Room</dt><dd>{booking.room}</dd></div>
          <div><dt>Check-in</dt><dd>{formatDate(booking.checkIn)}</dd></div>
          <div><dt>Check-out</dt><dd>{formatDate(booking.checkOut)}</dd></div>
          <div><dt>Guests &amp; rooms</dt><dd>{booking.adults + booking.children} guests · {booking.rooms} {booking.rooms === 1 ? 'room' : 'rooms'}</dd></div>
          <div><dt>Estimated stay total</dt><dd>${reservation?.estimatedTotal ?? booking.estimatedTotal} <small>before taxes</small></dd></div>
          {reservation && <div><dt>Payment status</dt><dd>{reservation.paymentStatus === 'paid' ? (reservation.paymentMethod === 'offline' ? 'Paid offline' : 'Paid') : 'Awaiting payment'}</dd></div>}
        </dl>
      </div>
      {error && <p className="form-message form-error" role="alert">{error}</p>}
      {loading ? <p role="status">Checking your account…</p> : reservation ? (
        <>
          <Link to="/my-account" className="button button-red">VIEW YOUR ACCOUNT</Link>
          {reservation.status !== 'cancelled' && reservation.paymentStatus !== 'paid' && (
            <div className="confirmation-payment-email">
              <a className="text-button" href={createPaymentProofEmailLink(reservation, user)}>EMAIL PAYMENT PROOF</a>
              <p>This opens an email draft to the hotel. Attach your receipt or payment confirmation; your request stays unpaid until the hotel verifies receipt.</p>
            </div>
          )}
        </>
      ) : reservationId ? (
        error ? <Link to="/my-account" className="button button-red">VIEW YOUR ACCOUNT</Link> : <p role="status">Loading your saved request…</p>
      ) : user ? (
        <button type="button" className="button button-red" onClick={submitReservation} disabled={busy}>
          {busy ? 'SAVING REQUEST…' : 'SUBMIT RESERVATION REQUEST'}
        </button>
      ) : (
        <div className="confirmation-auth-actions">
          <Link className="button button-red" to={withReturnTo('/login', returnTo)}>SIGN IN TO CONTINUE</Link>
          <Link className="text-button" to={withReturnTo('/signup', returnTo)}>Create an account</Link>
        </div>
      )}
      <a className="confirmation-support" href="tel:3032574241">Questions? Call 303-257-4241</a>
      <Link to="/new-orleans/reservations/" className="text-button confirmation-back">Change your search</Link>
    </section>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DatePicker from './DatePicker.jsx'
import GuestSelector from './GuestSelector.jsx'

function toLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysBetween(start, end) {
  return Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000)
}

function prettyDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
}

export default function BookingForm() {
  const today = toLocalDateString(new Date())
  const tomorrowDate = new Date()
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const dayAfterDate = new Date()
  dayAfterDate.setDate(dayAfterDate.getDate() + 2)

  const [checkIn, setCheckIn] = useState(toLocalDateString(tomorrowDate))
  const [checkOut, setCheckOut] = useState(toLocalDateString(dayAfterDate))
  const [guests, setGuests] = useState({ adults: 2, children: 0, rooms: 1 })
  const [errors, setErrors] = useState({})
  const [showSummary, setShowSummary] = useState(false)
  const summaryRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (showSummary) summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [showSummary])

  function handleCheckInChange(nextDate) {
    setCheckIn(nextDate)
    if (nextDate && checkOut <= nextDate) {
      const nextDay = new Date(`${nextDate}T00:00:00`)
      nextDay.setDate(nextDay.getDate() + 1)
      setCheckOut(toLocalDateString(nextDay))
    }
    setErrors((current) => ({ ...current, checkIn: '', checkOut: '' }))
    setShowSummary(false)
  }

  function handleSearch(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!checkIn || checkIn < today) nextErrors.checkIn = 'Choose a valid check-in date.'
    if (!checkOut || checkOut <= checkIn) nextErrors.checkOut = 'Check-out must be after check-in.'
    setErrors(nextErrors)
    setShowSummary(Object.keys(nextErrors).length === 0)
  }

  function viewRooms() {
    const query = new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(guests.adults),
      children: String(guests.children),
      rooms: String(guests.rooms),
    })
    navigate(`/new-orleans/reservations/rooms?${query.toString()}`)
  }

  function modifyReservation() {
    setShowSummary(false)
    setErrors({})
  }

  const nights = daysBetween(checkIn, checkOut)

  return (
    <section className="booking-section" id="modify" aria-labelledby="booking-heading">
      <div className="section-eyebrow">VIRGIN HOTELS NEW ORLEANS</div>
      <h2 id="booking-heading" className="booking-heading">ROOM RESERVATION</h2>
      <p className="booking-intro">The good stuff starts with a stay. Choose your dates to find your New Orleans pad.</p>
      <form className="booking-form" onSubmit={handleSearch} noValidate>
        <div className="booking-fields">
          <DatePicker
            label="CHECK-IN"
            value={checkIn}
            min={today}
            onChange={handleCheckInChange}
            error={errors.checkIn}
          />
          <DatePicker
            label="CHECK-OUT"
            value={checkOut}
            min={checkIn || today}
            onChange={(value) => {
              setCheckOut(value)
              setErrors((current) => ({ ...current, checkOut: '' }))
              setShowSummary(false)
            }}
            error={errors.checkOut}
          />
          <GuestSelector value={guests} onChange={(value) => { setGuests(value); setShowSummary(false) }} />
          <button className="button button-red search-button" type="submit">SEARCH AVAILABILITY</button>
        </div>
        <div className="booking-form-bottom">
          <span>Need to update a reservation?</span>
          <Link to="/new-orleans/reservations/#modify">Modify reservation</Link>
        </div>
      </form>

      {showSummary && (
        <div className="booking-summary" ref={summaryRef} aria-live="polite">
          <div className="summary-copy">
            <span className="summary-eyebrow">YOUR STAY, AT A GLANCE</span>
            <h3>Looking good.</h3>
            <p>{prettyDate(checkIn)} – {prettyDate(checkOut)} <span>·</span> {nights} {nights === 1 ? 'night' : 'nights'}</p>
            <p>{guests.adults} {guests.adults === 1 ? 'adult' : 'adults'}{guests.children ? `, ${guests.children} ${guests.children === 1 ? 'child' : 'children'}` : ''} <span>·</span> {guests.rooms} {guests.rooms === 1 ? 'room' : 'rooms'}</p>
            <small>Demo availability and prices are for illustration only.</small>
          </div>
          <div className="summary-actions">
            <button type="button" className="button button-red" onClick={viewRooms}>SEE AVAILABLE ROOMS</button>
            <button type="button" className="text-button" onClick={modifyReservation}>Modify dates & guests</button>
          </div>
        </div>
      )}
    </section>
  )
}

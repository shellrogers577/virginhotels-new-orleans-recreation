import { Link, useSearchParams } from 'react-router-dom'

const roomTypes = [
  {
    id: 'chamber-king',
    name: 'Chamber King',
    subtitle: 'A little room to do your thing.',
    description: 'A cleverly designed king room with a separate dressing area, a generous lounge, and all the comforts of your own place in the city.',
    rate: 229,
    image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85',
    features: ['1 king bed', 'Sleeps 2', 'Separate dressing area'],
  },
  {
    id: 'chamber-double',
    name: 'Chamber Double',
    subtitle: 'Room for your favorite people.',
    description: 'Make yourself at home in two comfortable beds, with a bright lounge and thoughtful details to make a group getaway feel easy.',
    rate: 249,
    image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
    features: ['2 queen beds', 'Sleeps 4', 'Separate dressing area'],
  },
  {
    id: 'grand-chamber-suite',
    name: 'Grand Chamber Suite',
    subtitle: 'A little extra room to celebrate.',
    description: 'Stretch out in a spacious suite with a king bed, separate living room and views across the Warehouse District.',
    rate: 359,
    image: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=85',
    features: ['1 king bed', 'Sleeps 3', 'Separate living room'],
  },
]

function stayLength(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1
  const count = Math.round((new Date(`${checkOut}T00:00:00`) - new Date(`${checkIn}T00:00:00`)) / 86400000)
  return Math.max(1, count)
}

function formatDate(value) {
  if (!value) return 'Dates not selected'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

export default function Rooms() {
  const [params] = useSearchParams()
  const checkIn = params.get('checkIn') || ''
  const checkOut = params.get('checkOut') || ''
  const guests = Number(params.get('adults') || 2) + Number(params.get('children') || 0)
  const rooms = Number(params.get('rooms') || 1)
  const nights = stayLength(checkIn, checkOut)

  return (
    <div className="results-page">
      <div className="results-heading">
        <span className="section-eyebrow">VIRGIN HOTELS NEW ORLEANS</span>
        <h1>Find your kind of room.</h1>
        <p>{formatDate(checkIn)} – {formatDate(checkOut)} <span>·</span> {nights} {nights === 1 ? 'night' : 'nights'} <span>·</span> {guests} {guests === 1 ? 'guest' : 'guests'} <span>·</span> {rooms} {rooms === 1 ? 'room' : 'rooms'}</p>
        <Link to="/new-orleans/reservations/">Edit your search</Link>
      </div>
      <div className="room-list">
        {roomTypes.map((room) => {
          const total = room.rate * nights * rooms
          const query = new URLSearchParams(params)
          query.set('room', room.id)
          query.set('rate', String(room.rate))
          return (
            <article className="room-card" key={room.id}>
              <img src={room.image} alt={`${room.name} guest room`} />
              <div className="room-card-copy">
                <span className="section-eyebrow">MAKE YOURSELF AT HOME</span>
                <h2>{room.name}</h2>
                <h3>{room.subtitle}</h3>
                <p>{room.description}</p>
                <ul>{room.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              </div>
              <div className="room-rate">
                <span className="rate-label">FROM</span>
                <strong>${room.rate}</strong>
                <span>per room / night</span>
                <small>${total} estimated total</small>
                <Link className="button button-red" to={`/new-orleans/reservations/confirmation?${query.toString()}`}>SELECT ROOM</Link>
              </div>
            </article>
          )
        })}
      </div>
      <p className="demo-disclaimer">Demo room options and prices only. No real inventory is checked and no payment is taken.</p>
    </div>
  )
}

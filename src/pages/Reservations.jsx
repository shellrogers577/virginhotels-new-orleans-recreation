import BookingForm from '../components/BookingForm.jsx'
import Promotion from '../components/Promotion.jsx'

export default function Reservations() {
  return (
    <>
      <section className="reservation-hero">
        <h1>HOLD TIGHT WHILE WE CHECK AVAILABILITY</h1>
      </section>
      <BookingForm />
      <Promotion />
      <section className="reservation-note">
        <span className="section-eyebrow">YOUR NEW ORLEANS STORY STARTS HERE</span>
        <p>Right in the Warehouse District, with the French Quarter just around the corner. We’ll save you a spot.</p>
        <a href="tel:3032574241">Questions? Call 303-257-4241</a>
      </section>
    </>
  )
}

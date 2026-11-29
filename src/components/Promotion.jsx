import { Link } from 'react-router-dom'

export default function Promotion() {
  return (
    <section className="promotion-band" aria-label="The Know member offer">
      <div className="promotion-photo" role="img" aria-label="A softly lit hotel lounge" />
      <div className="promotion-copy">
        <span className="section-eyebrow">A LITTLE MORE YOU</span>
        <h2>Member rates, upgrades &amp; Virgin Points</h2>
        <p>Join The Know for member-only rates, thoughtful extras and more ways to make your stay your own.</p>
        <Link className="button button-outline" to="/the-know/">DISCOVER THE KNOW</Link>
      </div>
    </section>
  )
}

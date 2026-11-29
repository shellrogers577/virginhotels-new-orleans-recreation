import { Link } from 'react-router-dom'
import { FaFacebookF, FaInstagram, FaYoutube } from 'react-icons/fa'

const footerGroups = [
  {
    title: 'RESERVATIONS',
    links: [
      ['Book a stay', '/new-orleans/reservations/'],
      ['Modify a reservation', '/new-orleans/reservations/'],
      ['Contact us', '/new-orleans/find-us'],
    ],
  },
  {
    title: 'ABOUT US',
    links: [
      ['The Hotel', '/new-orleans/the-hotel'],
      ['FAQs', '/new-orleans/faqs'],
      ['Careers', '/new-orleans/careers'],
      ['The Know', '/the-know/'],
    ],
  },
  {
    title: 'THE LEGAL BITS',
    links: [
      ['Privacy Policy', '/privacy-policy'],
      ['Terms & Conditions', '/terms-and-conditions'],
      ['Accessibility', '/accessibility'],
    ],
  },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-address">
          <Link className="footer-brand" to="/new-orleans/" aria-label="Virgin Hotels">
            <span className="brand-script">Virgin</span><span className="brand-hotels">HOTELS</span>
          </Link>
          <p>550 Baronne Street<br />New Orleans, LA 70113</p>
          <a href="tel:3032574241">303-257-4241</a>
          <a href="mailto:neworleans@virginhotels.com">Email the hotel</a>
        </div>
        {footerGroups.map((group) => (
          <nav className="footer-column" key={group.title} aria-label={group.title}>
            <h2>{group.title}</h2>
            {group.links.map(([label, to]) => <Link key={label} to={to}>{label}</Link>)}
          </nav>
        ))}
        <div className="footer-social">
          <h2>FOLLOW US</h2>
          <div className="social-links">
            <a href="https://www.instagram.com/virginhotelsnola/" aria-label="Instagram"><FaInstagram /></a>
            <a href="https://www.facebook.com/virginhotelsnola/" aria-label="Facebook"><FaFacebookF /></a>
            <a href="https://www.youtube.com/c/virginhotels" aria-label="YouTube"><FaYoutube /></a>
          </div>
          <Link to="/new-orleans/app">Mobile app</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Virgin Hotels. All rights reserved.</span>
        <span className="demo-label">Independent educational recreation · Demo only</span>
      </div>
    </footer>
  )
}

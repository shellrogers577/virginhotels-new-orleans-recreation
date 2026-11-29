import { useState } from 'react'
import { FiX } from 'react-icons/fi'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../AuthContext.js'

const links = [
  ['The Hotel', '/new-orleans/the-hotel'],
  ['Stay', '/new-orleans/stay'],
  ['Hotel Offers', '/new-orleans/hotel-offers'],
  ['Eat & Drink', '/new-orleans/eat-drink'],
  ['Meetings & Events', '/new-orleans/meetings-events'],
  ['Weddings', '/new-orleans/weddings'],
  ['Happenings', '/new-orleans/entertainment'],
  ['Reservations', '/new-orleans/reservations/'],
  ['Contact & Location', '/new-orleans/find-us'],
  ['Frequently Asked Questions', '/new-orleans/faqs'],
]

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-header">
      <div className="brand-bar">
        <Link className="brand-lockup" to="/new-orleans/" aria-label="Virgin Hotels New Orleans home">
          <span className="brand-script">Virgin</span>
          <span className="brand-hotels">HOTELS</span>
        </Link>
        <div className="know-lockup">
          <span className="know-title">THE KNOW</span>
          <div className="know-links">
            <Link to="/the-know/">LEARN MORE</Link>
            <span aria-hidden="true">|</span>
            {user ? (
              <>
                <Link to="/my-account">MY ACCOUNT</Link>
                <span aria-hidden="true">|</span>
                <button type="button" onClick={logout}>SIGN OUT</button>
              </>
            ) : (
              <Link to="/login">SIGN IN</Link>
            )}
          </div>
        </div>
      </div>
      <div className="location-bar">
        <button
          className={`menu-toggle${menuOpen ? ' is-open' : ''}`}
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="hotel-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <FiX aria-hidden="true" /> : <span className="hamburger-lines" aria-hidden="true"><i /><i /><i /></span>}
        </button>
        <Link className="location-name" to="/new-orleans/">NEW ORLEANS</Link>
        <Link className="location-reserve" to="/new-orleans/reservations/">BOOK A STAY</Link>
      </div>
      {menuOpen && (
        <div className="menu-backdrop" onClick={closeMenu}>
          <nav
            className="hotel-menu"
            id="hotel-menu"
            aria-label="Hotel navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="menu-heading">
              <span>NEW ORLEANS</span>
              <button type="button" className="menu-close" onClick={closeMenu} aria-label="Close menu">
                <FiX aria-hidden="true" />
              </button>
            </div>
            <div className="menu-link-list">
              {links.map(([label, to]) => (
                <NavLink key={to} to={to} onClick={closeMenu}>{label}</NavLink>
              ))}
            </div>
            <div className="menu-contact">
              <span>Need a hand?</span>
              <a href="tel:3032574241">303-257-4241</a>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

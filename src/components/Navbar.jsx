import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

export const CONTACT_EVENT = 'open-contact'

export function scrollToId(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const sections = [
  { label: 'About', id: 'about', index: '01' },
  { label: 'Toolkit', id: 'skills', index: '02' },
  { label: 'Projects', id: 'projects', index: '03' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const onBlog = location.pathname.startsWith('/blog')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  function go(id) {
    setOpen(false)
    if (location.pathname !== '/') {
      navigate('/')
      // Wait a tick for Home to mount before scrolling.
      setTimeout(() => scrollToId(id), 90)
    } else {
      scrollToId(id)
    }
  }

  function contact() {
    setOpen(false)
    window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
  }

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
      <div className="wrap nav-inner">
        <Link to="/" className="brand" aria-label="Home">
          <span className="brand-path">~/ahsan</span>
          <span className="brand-caret" aria-hidden="true" />
        </Link>

        <div className="nav-links">
          {sections.map(({ label, id, index }) => (
            <button
              key={id}
              type="button"
              className="nav-link"
              onClick={() => go(id)}
            >
              <span className="nav-index">{index}</span>
              {label}
            </button>
          ))}
          <Link
            to="/blog"
            className={`nav-link${onBlog ? ' active' : ''}`}
          >
            <span className="nav-index">04</span>
            Blog
          </Link>
          <button type="button" className="nav-cta" onClick={contact}>
            Contact
          </button>
        </div>

        <button
          type="button"
          className="nav-menu-btn"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      {open && (
        <div className="nav-panel">
          {sections.map(({ label, id, index }) => (
            <button
              key={id}
              type="button"
              className="nav-panel-link"
              onClick={() => go(id)}
            >
              <span className="nav-index">{index}</span>
              {label}
            </button>
          ))}
          <Link to="/blog" className="nav-panel-link">
            <span className="nav-index">04</span>
            Blog
          </Link>
          <button
            type="button"
            className="nav-panel-link nav-panel-cta"
            onClick={contact}
          >
            Contact
          </button>
        </div>
      )}
    </nav>
  )
}

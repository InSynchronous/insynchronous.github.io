import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CONTACT_EVENT, scrollToId } from '../utils/navigation'

const sections = [
  { label: 'About', id: 'about', index: '01' },
  { label: 'Toolkit', id: 'skills', index: '02' },
  { label: 'Projects', id: 'projects', index: '03' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [openPath, setOpenPath] = useState(null)
  const location = useLocation()
  const locationKey = `${location.pathname}${location.search}${location.hash}`
  const open = openPath === locationKey
  const onBlog = location.pathname.startsWith('/blog')
  const onGames = location.pathname.startsWith('/games') || location.pathname === '/'
  const onProjects = location.pathname.startsWith('/projects')
  const onHome = location.pathname === '/'

  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24)
        ticking = false
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function closeMenu() {
    setOpenPath(null)
  }

  function go(id, e) {
    if (!onHome) {
      closeMenu()
      return // let the real href navigation happen
    }
    e.preventDefault()
    closeMenu()
    scrollToId(id)
    if (window.history?.replaceState) {
      window.history.replaceState(null, '', `/#${id}`)
    }
  }

  function contact() {
    closeMenu()
    window.dispatchEvent(new CustomEvent(CONTACT_EVENT))
  }

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
      <div className="wrap nav-inner">
        <Link to="/" className="brand" aria-label="Home" onClick={closeMenu}>
          <span className="brand-path">~/ahsan</span>
          <span className="brand-caret" aria-hidden="true" />
        </Link>

        <div className="nav-links">
          {sections.map(({ label, id, index }) => (
            <a
              key={id}
              className="nav-link"
              href={onHome ? `#${id}` : `/#${id}`}
              onClick={(e) => go(id, e)}
            >
              <span className="nav-index">{index}</span>
              {label}
            </a>
          ))}
          <Link
            to="/blog/"
            className={`nav-link${onBlog ? ' active' : ''}`}
          >
            <span className="nav-index">04</span>
            Blog
          </Link>
          <Link
            to="/projects/"
            className={`nav-link${onProjects ? ' active' : ''}`}
          >
            <span className="nav-index">05</span>
            Gallery
          </Link>
          <Link
            to="/games/"
            className={`nav-link${onGames ? ' active' : ''}`}
          >
            <span className="nav-index">06</span>
            Games
          </Link>
          <button type="button" className="nav-cta" onClick={contact}>
            Contact
          </button>
        </div>

        <button
          type="button"
          className="nav-menu-btn"
          onClick={() => setOpenPath(open ? null : locationKey)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      {open && (
        <div className="nav-panel">
          {sections.map(({ label, id, index }) => (
            <a
              key={id}
              className="nav-panel-link"
              href={onHome ? `#${id}` : `/#${id}`}
              onClick={(e) => go(id, e)}
            >
              <span className="nav-index">{index}</span>
              {label}
            </a>
          ))}
          <Link to="/blog/" className="nav-panel-link" onClick={closeMenu}>
            <span className="nav-index">04</span>
            Blog
          </Link>
          <Link to="/projects/" className="nav-panel-link" onClick={closeMenu}>
            <span className="nav-index">05</span>
            Gallery
          </Link>
          <Link to="/games/" className="nav-panel-link" onClick={closeMenu}>
            <span className="nav-index">06</span>
            Games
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

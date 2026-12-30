import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CONTACT_EVENT, scrollToId } from '../utils/navigation'

const sections = [
  { label: 'Toolkit', id: 'skills', index: '01' },
  { label: 'About', id: 'about', index: '02' },
  { label: 'Projects', id: 'projects', index: '03' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const [openPath, setOpenPath] = useState(null)
  const navRef = useRef(null)
  const location = useLocation()
  const locationKey = `${location.pathname}${location.search}${location.hash}`
  const open = openPath === locationKey
  const onBlog = location.pathname.startsWith('/blog')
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

  useEffect(() => {
    if (!onHome || typeof IntersectionObserver === 'undefined') return
    const els = sections
      .map(({ id }) => document.getElementById(id))
      .filter(Boolean)
    if (els.length === 0) return
    const ratios = new Map()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
        let best = ''
        let bestRatio = 0
        for (const { id } of sections) {
          const r = ratios.get(id) || 0
          if (r > bestRatio) {
            bestRatio = r
            best = id
          }
        }
        setActiveSection(window.scrollY < 160 ? '' : best)
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75] },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [onHome])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenPath(null)
    }
    const onClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenPath(null)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [open])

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
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav ref={navRef} className={`navbar${scrolled ? ' scrolled' : ''}`} aria-label="Primary">
        <div className="wrap nav-inner">
          <Link to="/" className="brand" aria-label="Ahsan Ahmed home" onClick={closeMenu}>
            <span className="brand-path">~/ahsan</span>
            <span className="brand-caret" aria-hidden="true" />
          </Link>

          <div className="nav-links">
            {sections.map(({ label, id, index }) => (
              <a
                key={id}
                className={`nav-link${onHome && activeSection === id ? ' active' : ''}`}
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
              aria-current={onBlog ? 'page' : undefined}
            >
              <span className="nav-index">04</span>
              Blog
            </Link>
            <Link
              to="/projects/"
              className={`nav-link${onProjects ? ' active' : ''}`}
              aria-current={onProjects ? 'page' : undefined}
            >
              <span className="nav-index">05</span>
              Gallery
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
            aria-controls="mobile-nav-panel"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>

        {open && (
          <div id="mobile-nav-panel" className="nav-panel">
            {sections.map(({ label, id, index }) => (
              <a
                key={id}
                className={`nav-panel-link${onHome && activeSection === id ? ' active' : ''}`}
                href={onHome ? `#${id}` : `/#${id}`}
                onClick={(e) => go(id, e)}
              >
                <span className="nav-index">{index}</span>
                {label}
              </a>
            ))}
            <Link
              to="/blog/"
              className={`nav-panel-link${onBlog ? ' active' : ''}`}
              aria-current={onBlog ? 'page' : undefined}
              onClick={closeMenu}
            >
              <span className="nav-index">04</span>
              Blog
            </Link>
            <Link
              to="/projects/"
              className={`nav-panel-link${onProjects ? ' active' : ''}`}
              aria-current={onProjects ? 'page' : undefined}
              onClick={closeMenu}
            >
              <span className="nav-index">05</span>
              Gallery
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
    </>
  )
}

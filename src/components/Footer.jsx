import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GITHUB_URL, LINKEDIN_URL } from './ContactModal'
import { scrollToId } from '../utils/navigation'

export default function Footer() {
  const location = useLocation()
  const navigate = useNavigate()

  function toTop(e) {
    e.preventDefault()
    if (location.pathname !== '/') {
      navigate('/')
      setTimeout(() => scrollToId('hero'), 90)
    } else {
      scrollToId('hero')
    }
  }

  return (
    <footer id="contact" className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <p className="kicker">
              <span className="kicker-rule" />
              05 — Contact
            </p>
            <p className="footer-line">
              The fastest way to reach me is via LinkedIn. I check my messages frequently.
            </p>
          </div>
          <div className="footer-cols">
            <ul className="footer-links" aria-label="Site">
              <li>
                <Link to="/projects/">Projects</Link>
              </li>
              <li>
                <Link to="/blog/">Blog</Link>
              </li>
              <li>
                <Link to="/games/">Games</Link>
              </li>
              <li>
                <Link to="/neural/">Neural network demo</Link>
              </li>
              <li>
                <Link to="/horn/">Gabriel&apos;s horn</Link>
              </li>
            </ul>
            <ul className="footer-links" aria-label="Elsewhere">
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                  GitHub <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
                  LinkedIn <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <a href="#hero" onClick={toTop}>
                  Back to top <span aria-hidden="true">↑</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} Ahsan Ahmed</span>
        </div>
      </div>
    </footer>
  )
}

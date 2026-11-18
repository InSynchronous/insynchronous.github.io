import { useLocation, useNavigate } from 'react-router-dom'
import { GITHUB_URL, LINKEDIN_URL } from './ContactModal'
import { scrollToId } from './Navbar'

export default function Footer() {
  const location = useLocation()
  const navigate = useNavigate()

  function toTop() {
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
              Fastest through GitHub or LinkedIn. I read everything.
            </p>
          </div>
          <ul className="footer-links">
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
              <button type="button" onClick={toTop}>
                Back to top <span aria-hidden="true">↑</span>
              </button>
            </li>
          </ul>
        </div>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} Ahsan Ahmed</span>
          <span>Built by hand with React + Three.js. No cookies, no tracking.</span>
        </div>
      </div>
    </footer>
  )
}

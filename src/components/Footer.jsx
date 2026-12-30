import { Link, useLocation, useNavigate } from 'react-router-dom'
import { EMAIL, EMAIL_URL, GITHUB_URL, LINKEDIN_URL } from './ContactModal'
import { scrollToId } from '../utils/navigation'
import Reveal from './Reveal'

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
        <Reveal>
          <div className="footer-grid">
            <div>
              <p className="kicker">
                <span className="kicker-rule" />
                Contact
              </p>
              <p className="footer-line">
                The fastest way to reach me is email:{' '}
                <a href={EMAIL_URL}>{EMAIL}</a>.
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
                  <a href="/neural/">Neural network demo</a>
                </li>
                <li>
                  <Link to="/horn/">Gabriel&apos;s horn</Link>
                </li>
                <li>
                  <a href="/rss.xml">RSS feed</a>
                </li>
              </ul>
              <ul className="footer-links" aria-label="Elsewhere">
                <li>
                  <a href={EMAIL_URL}>Email</a>
                </li>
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
        </Reveal>
        <div className="footer-base">
          <span>© {new Date().getFullYear()} Ahsan Ahmed</span>
        </div>
      </div>
    </footer>
  )
}

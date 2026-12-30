import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main" className="page">
        <div className="wrap" style={{ padding: '6rem 0' }}>
          <p className="kicker">
            <span className="kicker-rule" />
            404
          </p>
          <h1 className="page-title">Page not found</h1>
          <p className="page-sub">
            That URL does not exist. Try the <Link to="/">home page</Link>,{' '}
            <Link to="/projects/">projects</Link>, or the <Link to="/blog/">blog</Link>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  )
}

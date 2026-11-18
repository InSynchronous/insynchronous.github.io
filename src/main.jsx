import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

// HashRouter, not BrowserRouter: GitHub Pages serves static files with no
// SPA fallback, so hash-based routes (#/blog/slug) are the only way
// deep links and refreshes keep working once deployed.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

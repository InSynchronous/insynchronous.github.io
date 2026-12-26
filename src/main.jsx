import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { initAnalytics } from './analytics.js'
import { isKnownPath } from './seo/metadata.js'
import './index.css'

// GitHub Pages serves static files with no SPA fallback. Every public route is
// prerendered to its own dist/<route>/index.html at build time, so real paths
// work on refresh and are indexable; BrowserRouter handles navigation after
// hydration.
const GAME_PATHS = [
  '/tictactoe',
  '/connect4',
  '/2048',
  '/snake',
  '/chess',
  '/carrom',
  '/soccer',
  '/wave',
  '/tower-defence',
]
const isGameRoute = GAME_PATHS.some(
  (p) => window.location.pathname === p || window.location.pathname === `${p}/`,
)

initAnalytics()

const root = document.getElementById('root')
const tree = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Game engines seed random state in initializers; let them render fresh on
// the client instead of hydrating mismatched random boards. Unknown paths get
// the prerendered 404 shell, so render client-side instead of hydrating.
const hasPrerenderedMarkup = root.firstElementChild !== null
const canHydrate =
  hasPrerenderedMarkup &&
  !isGameRoute &&
  !window.location.search &&
  isKnownPath(window.location.pathname)
if (canHydrate) {
  hydrateRoot(root, tree)
} else {
  createRoot(root).render(tree)
}

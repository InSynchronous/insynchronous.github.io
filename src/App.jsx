import { lazy, Suspense, useEffect } from 'react'
import './App.css'
import { Routes, Route, useLocation } from 'react-router-dom'
import ContactHost from './components/ContactHost'
import ErrorBoundary from './components/ErrorBoundary'
import SeoManager from './components/SeoManager'
import { scrollToId } from './utils/navigation'

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '')
      const t = setTimeout(() => scrollToId(id), 60)
      return () => clearTimeout(t)
    }
    if (pathname !== '/') window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

const Home = lazy(() => import('./Home'))
const BlogIndex = lazy(() => import('./pages/BlogIndex'))
const BlogPost = lazy(() => import('./pages/BlogPost'))
const ProjectsGallery = lazy(() => import('./pages/ProjectsGallery'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const TicTacToe = lazy(() => import('./pages/TicTacToe'))
const Connect4 = lazy(() => import('./pages/Connect4'))
const Game2048 = lazy(() => import('./pages/Game2048'))
const SnakeGame = lazy(() => import('./pages/Snake'))
const ChessGame = lazy(() => import('./pages/Chess'))
const Carrom = lazy(() => import('./pages/Carrom'))
const Soccer = lazy(() => import('./pages/Soccer'))
const Wave = lazy(() => import('./pages/Wave'))
const TowerDefence = lazy(() => import('./pages/TowerDefence'))
const Games = lazy(() => import('./pages/Games'))
const Horn = lazy(() => import('./pages/Horn'))
const NotFound = lazy(() => import('./pages/NotFound'))

function Loading() {
  return (
    <div className="wrap" style={{ padding: '8rem 1.5rem' }} aria-busy="true">
      <p className="kicker">
        <span className="kicker-rule" />
        loading
      </p>
    </div>
  )
}

function Broken() {
  return (
    <div className="wrap" style={{ padding: '8rem 1.5rem' }}>
      <p className="kicker">
        <span className="kicker-rule" />
        error
      </p>
      <h1 className="page-title">Something broke</h1>
      <p className="page-sub">
        Reload the page, or <a href="/">head home</a>.
      </p>
    </div>
  )
}

function App() {
  return (
    <>
      <SeoManager />
      <ScrollManager />
      <ErrorBoundary fallback={<Broken />}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blog" element={<BlogIndex />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/projects" element={<ProjectsGallery />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/tictactoe" element={<TicTacToe />} />
            <Route path="/connect4" element={<Connect4 />} />
            <Route path="/2048" element={<Game2048 />} />
            <Route path="/snake" element={<SnakeGame />} />
            <Route path="/chess" element={<ChessGame />} />
            <Route path="/carrom" element={<Carrom />} />
            <Route path="/soccer" element={<Soccer />} />
            <Route path="/wave" element={<Wave />} />
            <Route path="/tower-defence" element={<TowerDefence />} />
            <Route path="/games" element={<Games />} />
            <Route path="/horn" element={<Horn />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <ContactHost />
    </>
  )
}

export default App

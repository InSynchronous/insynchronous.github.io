import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './Home'
import BlogIndex from './pages/BlogIndex'
import BlogPost from './pages/BlogPost'
import ProjectsGallery from './pages/ProjectsGallery'
import TicTacToe from './pages/TicTacToe'
import Connect4 from './pages/Connect4'
import Game2048 from './pages/Game2048'
import SnakeGame from './pages/Snake'
import ChessGame from './pages/Chess'
import Carrom from './pages/Carrom'
import Soccer from './pages/Soccer'
import Wave from './pages/Wave'
import TowerDefence from './pages/TowerDefence'
import Games from './pages/Games'
import Horn from './pages/Horn'
import ContactHost from './components/ContactHost'
import ErrorBoundary from './components/ErrorBoundary'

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
      <ErrorBoundary fallback={<Broken />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/projects" element={<ProjectsGallery />} />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
      <ContactHost />
    </>
  )
}

export default App

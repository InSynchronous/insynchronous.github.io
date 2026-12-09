import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './Home'
import BlogIndex from './pages/BlogIndex'
import BlogPost from './pages/BlogPost'
import ProjectsGallery from './pages/ProjectsGallery'
import TicTacToe from './pages/TicTacToe'
import Connect4 from './pages/Connect4'
import Games from './pages/Games'
import ContactHost from './components/ContactHost'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blog" element={<BlogIndex />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/projects" element={<ProjectsGallery />} />
        <Route path="/tictactoe" element={<TicTacToe />} />
        <Route path="/connect4" element={<Connect4 />} />
        <Route path="/games" element={<Games />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ContactHost />
    </>
  )
}

export default App

import { Link } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import '../styles/games.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const SIZE = 4
const BEST_KEY = 'ahsan-2048-best'

const KEY_DIRS = {
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
}

function emptyBoard() {
  return Array(SIZE * SIZE).fill(0)
}

function addRandomTile(board) {
  const empties = []
  for (let i = 0; i < board.length; i++) {
    if (!board[i]) empties.push(i)
  }
  if (!empties.length) return board
  const next = [...board]
  const idx = empties[Math.floor(Math.random() * empties.length)]
  next[idx] = Math.random() < 0.9 ? 2 : 4
  return next
}

function freshBoard() {
  return addRandomTile(addRandomTile(emptyBoard()))
}

function slideLine(line) {
  const tiles = line.filter(Boolean)
  const out = []
  let gained = 0
  for (let i = 0; i < tiles.length; i++) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2
      out.push(merged)
      gained += merged
      i++
    } else {
      out.push(tiles[i])
    }
  }
  while (out.length < SIZE) out.push(0)
  return [out, gained]
}

// returns new board, score gained, and whether anything moved
function moveBoard(board, dir) {
  const next = emptyBoard()
  let gained = 0

  for (let i = 0; i < SIZE; i++) {
    const indices = []
    for (let j = 0; j < SIZE; j++) {
      if (dir === 'left') indices.push(i * SIZE + j)
      else if (dir === 'right') indices.push(i * SIZE + (SIZE - 1 - j))
      else if (dir === 'up') indices.push(j * SIZE + i)
      else indices.push((SIZE - 1 - j) * SIZE + i)
    }
    const line = indices.map((idx) => board[idx])
    const [slid, lineGain] = slideLine(line)
    gained += lineGain
    indices.forEach((idx, j) => {
      next[idx] = slid[j]
    })
  }

  const moved = next.some((v, i) => v !== board[i])
  return { board: next, gained, moved }
}

function hasMoves(board) {
  for (let i = 0; i < board.length; i++) {
    if (!board[i]) return true
    const r = Math.floor(i / SIZE)
    const c = i % SIZE
    if (c + 1 < SIZE && board[i] === board[i + 1]) return true
    if (r + 1 < SIZE && board[i] === board[i + SIZE]) return true
  }
  return false
}

function readBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    const n = raw ? Number(raw) : 0
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch {
    return 0
  }
}

export default function Game2048() {
  const [board, setBoard] = useState(freshBoard)
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest)
  const [status, setStatus] = useState('playing') // playing | won | over
  const keptGoingRef = useRef(false)
  const touchRef = useRef(null)

  const restart = useCallback(() => {
    keptGoingRef.current = false
    setBoard(freshBoard())
    setScore(0)
    setStatus('playing')
  }, [])

  const applyMove = useCallback(
    (dir) => {
      if (status !== 'playing') return
      const { board: slid, gained, moved } = moveBoard(board, dir)
      if (!moved) return
      const next = addRandomTile(slid)
      const nextScore = score + gained
      setBoard(next)
      setScore(nextScore)
      setBest((prev) => {
        const val = Math.max(prev, nextScore)
        try {
          localStorage.setItem(BEST_KEY, String(val))
        } catch {
          // storage unavailable, keep in-memory best
        }
        return val
      })
      if (!keptGoingRef.current && next.some((v) => v >= 2048)) {
        setStatus('won')
      } else if (!hasMoves(next)) {
        setStatus('over')
      }
    },
    [board, score, status]
  )

  const keepPlaying = useCallback(() => {
    keptGoingRef.current = true
    setStatus(hasMoves(board) ? 'playing' : 'over')
  }, [board])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const dir = KEY_DIRS[e.key.toLowerCase()]
      if (!dir) return
      e.preventDefault()
      applyMove(dir)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [applyMove])

  function onTouchStart(e) {
    const t = e.changedTouches[0]
    touchRef.current = { x: t.clientX, y: t.clientY }
  }

  function onTouchEnd(e) {
    const start = touchRef.current
    touchRef.current = null
    if (!start) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    if (Math.abs(dx) > Math.abs(dy)) {
      applyMove(dx > 0 ? 'right' : 'left')
    } else {
      applyMove(dy > 0 ? 'down' : 'up')
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal immediate>
            <Link to="/games/" className="back-link">
              ← Games
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              secret · single player
            </p>
            <h1 className="page-title">2048</h1>
            <p className="page-sub">
              Slide tiles on a 4×4 grid and merge matching numbers. Reach 2048,
              then keep going if you like. Best score stays in this browser.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="g2048-game">
              <div className="g2048-top">
                <div className="ttt-panel g2048-stat">
                  <span className="ttt-label">score</span>
                  <span className="g2048-stat-value">{score}</span>
                </div>
                <div className="ttt-panel g2048-stat">
                  <span className="ttt-label">best</span>
                  <span className="g2048-stat-value">{best}</span>
                </div>
                <button type="button" className="ttt-btn ttt-btn-small" onClick={restart}>
                  New game
                </button>
              </div>

              <div className="ttt-turn g2048-status">
                {status === 'won'
                  ? '2048. You win.'
                  : status === 'over'
                    ? 'No moves left.'
                    : 'Arrow keys, WASD, or swipe.'}
              </div>

              <div
                className="g2048-board"
                role="grid"
                aria-label="2048 board"
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
              >
                {board.map((value, i) => (
                  <div
                    key={i}
                    className={`g2048-cell${value ? ' filled' : ''}`}
                    data-v={value || undefined}
                    role="gridcell"
                    aria-label={value ? String(value) : 'empty'}
                  >
                    {value || ''}
                  </div>
                ))}
              </div>

              {status === 'won' && (
                <div className="ttt-actions">
                  <button type="button" className="ttt-btn ttt-btn-small" onClick={keepPlaying}>
                    Keep going
                  </button>
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={restart}
                  >
                    New game
                  </button>
                </div>
              )}

              {status === 'over' && (
                <div className="ttt-actions">
                  <button type="button" className="ttt-btn ttt-btn-small" onClick={restart}>
                    Restart
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

import { Link } from 'react-router-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import '../styles/games.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const SIZE = 17
const START_SPEED = 140
const MIN_SPEED = 70
const BEST_KEY = 'ahsan-snake-best'

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const KEY_DIRS = {
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
}

function cellKey(cell) {
  return cell.y * SIZE + cell.x
}

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y
}

function spawnFood(snake) {
  const taken = new Set(snake.map(cellKey))
  const free = []
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (!taken.has(i)) free.push(i)
  }
  if (!free.length) return null
  const pick = free[Math.floor(Math.random() * free.length)]
  return { x: pick % SIZE, y: Math.floor(pick / SIZE) }
}

function makeGame(best) {
  const snake = [
    { x: 8, y: 8 },
    { x: 7, y: 8 },
    { x: 6, y: 8 },
  ]
  return {
    snake,
    dir: DIRECTIONS.right,
    queue: [],
    food: spawnFood(snake),
    score: 0,
    best,
    status: 'idle',
  }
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

function queueDirection(game, name) {
  const dir = DIRECTIONS[name]

  if (game.status === 'idle') {
    const opposite = dir.x === -game.dir.x && dir.y === -game.dir.y
    if (opposite) return game
    const same = dir.x === game.dir.x && dir.y === game.dir.y
    return {
      ...game,
      status: 'playing',
      queue: same ? [] : [dir],
    }
  }

  if (game.status !== 'playing') return game

  const last = game.queue.length ? game.queue[game.queue.length - 1] : game.dir
  const same = dir.x === last.x && dir.y === last.y
  const opposite = dir.x === -last.x && dir.y === -last.y
  if (same || opposite || game.queue.length >= 2) return game

  return { ...game, queue: [...game.queue, dir] }
}

function advance(game) {
  if (game.status !== 'playing') return game

  const queue = [...game.queue]
  const dir = queue.length ? queue.shift() : game.dir
  const head = game.snake[0]
  const next = { x: head.x + dir.x, y: head.y + dir.y }

  if (next.x < 0 || next.y < 0 || next.x >= SIZE || next.y >= SIZE) {
    return { ...game, dir, queue, status: 'over' }
  }

  const eats = game.food !== null && sameCell(next, game.food)
  // The tail cell frees up this tick unless the snake is growing into it.
  const body = eats ? game.snake : game.snake.slice(0, -1)
  if (body.some((cell) => sameCell(cell, next))) {
    return { ...game, dir, queue, status: 'over' }
  }

  const snake = [next, ...body]
  if (!eats) {
    return { ...game, snake, dir, queue }
  }

  const score = game.score + 10
  const food = spawnFood(snake)
  return {
    ...game,
    snake,
    dir,
    queue,
    food,
    score,
    best: Math.max(game.best, score),
    status: food ? 'playing' : 'won',
  }
}

function togglePause(game) {
  if (game.status === 'playing') return { ...game, status: 'paused' }
  if (game.status === 'paused') return { ...game, status: 'playing' }
  return game
}

function statusText(game) {
  if (game.status === 'paused') return 'Paused. Space resumes.'
  if (game.status === 'over') {
    return `Game over. Length ${game.snake.length}, score ${game.score}.`
  }
  if (game.status === 'won') {
    return `Full board. Length ${game.snake.length}, score ${game.score}.`
  }
  if (game.status === 'idle') {
    return 'Arrow keys, WASD, or swipe. Any direction starts.'
  }
  return 'Arrow keys, WASD, or swipe. Space pauses.'
}

export default function Snake() {
  const [game, setGame] = useState(() => makeGame(readBest()))
  const touchRef = useRef(null)

  const speed = Math.max(
    MIN_SPEED,
    START_SPEED - Math.floor(game.score / 30) * 8
  )

  useEffect(() => {
    if (game.status !== 'playing') return undefined
    const id = setInterval(() => setGame(advance), speed)
    return () => clearInterval(id)
  }, [game.status, speed])

  useEffect(() => {
    try {
      localStorage.setItem(BEST_KEY, String(game.best))
    } catch {
      // Storage blocked, keep the best score in memory for this visit.
    }
  }, [game.best])

  useEffect(() => {
    function onVisibilityChange() {
      if (!document.hidden) return
      setGame((g) => (g.status === 'playing' ? { ...g, status: 'paused' } : g))
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const el = e.target
      if (el instanceof HTMLElement) {
        const tag = el.tagName
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          el.isContentEditable
        ) {
          return
        }
      }

      const key = e.key.toLowerCase()
      if (KEY_DIRS[key]) {
        e.preventDefault()
        setGame((g) => queueDirection(g, KEY_DIRS[key]))
        return
      }

      if (e.key === ' ' || key === 'spacebar') {
        // Let a focused button handle its own Space activation.
        if (el instanceof HTMLElement && el.closest('button, a')) return
        e.preventDefault()
        setGame(togglePause)
        return
      }

      if (key === 'enter') {
        if (el instanceof HTMLElement && el.closest('button, a, input')) return
        setGame((g) =>
          g.status === 'over' || g.status === 'won' ? makeGame(g.best) : g
        )
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const turn = useCallback((name) => {
    setGame((g) => queueDirection(g, name))
  }, [])

  const pause = useCallback(() => {
    setGame(togglePause)
  }, [])

  const restart = useCallback(() => {
    setGame((g) => makeGame(g.best))
  }, [])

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
      turn(dx > 0 ? 'right' : 'left')
    } else {
      turn(dy > 0 ? 'down' : 'up')
    }
  }

  const { snake, food, score, best, status } = game
  const body = new Map()
  snake.forEach((cell, i) => body.set(cellKey(cell), i))
  const foodKey = food ? cellKey(food) : -1
  const finished = status === 'over' || status === 'won'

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
            <h1 className="page-title">Snake</h1>
            <p className="page-sub">
              Eat, grow, don&apos;t hit the walls or your own tail. It gets faster
              every few bites. Arrow keys, WASD, swipe, or the pad on your phone.
              Best score stays in this browser.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="snake-game">
              <div className="snake-top">
                <div className="ttt-panel snake-stat">
                  <span className="ttt-label">score</span>
                  <span className="snake-stat-value">{score}</span>
                </div>
                <div className="ttt-panel snake-stat">
                  <span className="ttt-label">best</span>
                  <span className="snake-stat-value">{best}</span>
                </div>
                <button
                  type="button"
                  className="ttt-btn ttt-btn-small"
                  onClick={pause}
                  disabled={status !== 'playing' && status !== 'paused'}
                >
                  {status === 'paused' ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  className="ttt-btn ttt-btn-small ttt-btn-alt"
                  onClick={restart}
                >
                  New game
                </button>
              </div>

              <div className="ttt-turn snake-status" aria-live="polite">
                {statusText(game)}
              </div>

              <div
                className={`snake-board${status === 'paused' ? ' paused' : ''}`}
                style={{ '--snake-cols': SIZE }}
                role="img"
                aria-label={`Snake board, ${SIZE} by ${SIZE}. Score ${score}. ${statusText(game)}`}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
              >
                {Array.from({ length: SIZE * SIZE }, (_, i) => {
                  const tail = body.get(i)
                  let cls = 'snake-cell'
                  if (tail !== undefined) {
                    cls += tail === 0 ? ' head' : ' body'
                  } else if (i === foodKey) {
                    cls += ' food'
                  }
                  return (
                    <div
                      key={i}
                      className={cls}
                      style={tail > 0 ? { '--tail': tail } : undefined}
                      aria-hidden="true"
                    />
                  )
                })}
              </div>

              <div className="snake-pad" role="group" aria-label="Direction pad">
                <button
                  type="button"
                  className="snake-pad-btn snake-pad-up"
                  onClick={() => turn('up')}
                  aria-label="Turn up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="snake-pad-btn snake-pad-left"
                  onClick={() => turn('left')}
                  aria-label="Turn left"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="snake-pad-btn snake-pad-down"
                  onClick={() => turn('down')}
                  aria-label="Turn down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="snake-pad-btn snake-pad-right"
                  onClick={() => turn('right')}
                  aria-label="Turn right"
                >
                  →
                </button>
              </div>

              {finished && (
                <div className="ttt-actions">
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small"
                    onClick={restart}
                  >
                    {status === 'won' ? 'Play again' : 'Restart'}
                  </button>
                  <span className="ttt-role">
                    length {snake.length} · speed{' '}
                    {Math.round(START_SPEED / speed)}×
                  </span>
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

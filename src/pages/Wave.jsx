import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import {
  PLAYER_R,
  PLAYER_X,
  VIEW_H,
  VIEW_W,
  createGame,
  press,
  release,
  scoreOf,
  step,
} from '../wave/engine'

const BEST_KEY = 'ahsan-wave-best'
const CW = VIEW_W
const CH = VIEW_H

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}

function drawWorld(ctx, game, particles, shake) {
  const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0
  const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0
  ctx.save()
  ctx.translate(shakeX, shakeY)

  // Background gradient + scrolling grid.
  const gradient = ctx.createLinearGradient(0, 0, 0, CH)
  gradient.addColorStop(0, '#171233')
  gradient.addColorStop(0.55, '#241458')
  gradient.addColorStop(1, '#12082e')
  ctx.fillStyle = gradient
  ctx.fillRect(-20, -20, CW + 40, CH + 40)

  const grid = 60
  const offset = -(game.distance % grid)
  ctx.strokeStyle = 'rgba(120,90,255,0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = offset; x < CW; x += grid) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, CH)
  }
  for (let y = grid; y < CH; y += grid) {
    ctx.moveTo(0, y)
    ctx.lineTo(CW, y)
  }
  ctx.stroke()

  // Floor and ceiling rails.
  ctx.fillStyle = '#00e5ff'
  ctx.fillRect(0, 0, CW, 4)
  ctx.fillRect(0, CH - 4, CW, 4)
  ctx.fillStyle = 'rgba(0,229,255,0.25)'
  ctx.fillRect(0, 4, CW, 3)
  ctx.fillRect(0, CH - 7, CW, 3)

  // Obstacles: dark blocks with a neon outline.
  for (const obs of game.obstacles) {
    const sx = obs.x - game.distance
    if (sx > CW || sx + obs.w < 0) continue
    ctx.fillStyle = '#1b0f3a'
    ctx.fillRect(sx, obs.y0, obs.w, obs.y1 - obs.y0)
    ctx.strokeStyle = '#7c4dff'
    ctx.lineWidth = 3
    ctx.strokeRect(sx, obs.y0, obs.w, obs.y1 - obs.y0)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 1
    ctx.strokeRect(sx + 3, obs.y0 + 3, obs.w - 6, obs.y1 - obs.y0 - 6)
  }

  // Wave trail.
  if (game.trail.length > 1) {
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const [width, style] of [
      [10, 'rgba(0,229,255,0.18)'],
      [5, '#00e5ff'],
      [2, '#ffffff'],
    ]) {
      ctx.lineWidth = width
      ctx.strokeStyle = style
      ctx.beginPath()
      game.trail.forEach((point, i) => {
        const sx = point.x - game.distance
        if (i === 0) ctx.moveTo(sx, point.y)
        else ctx.lineTo(sx, point.y)
      })
      ctx.stroke()
    }
    ctx.restore()
  }

  // Particles.
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife)
    ctx.fillStyle = particle.color
    ctx.beginPath()
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Player: classic GD wave arrow, rotated toward its climb/dive angle.
  if (game.phase !== 'dead') {
    const angle = Math.atan2(game.vy, Math.max(game.speed, 1))
    ctx.save()
    ctx.translate(PLAYER_X, game.y)
    ctx.rotate(game.phase === 'ready' ? Math.sin(game.elapsed * 2.2) * 0.3 : angle)
    ctx.shadowColor = '#00e5ff'
    ctx.shadowBlur = 16
    ctx.fillStyle = '#00e5ff'
    ctx.beginPath()
    ctx.moveTo(PLAYER_R + 4, 0)
    ctx.lineTo(-PLAYER_R, -PLAYER_R * 0.8)
    ctx.lineTo(-PLAYER_R * 0.35, 0)
    ctx.lineTo(-PLAYER_R, PLAYER_R * 0.8)
    ctx.closePath()
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(PLAYER_R, 0)
    ctx.lineTo(-PLAYER_R * 0.4, -PLAYER_R * 0.4)
    ctx.lineTo(-PLAYER_R * 0.4, PLAYER_R * 0.4)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()

  // Score HUD.
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.font = '700 34px sans-serif'
  ctx.fillText(String(scoreOf(game)), CW / 2, 44)
  ctx.font = '400 14px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.fillText(`best ${game.best}`, CW / 2, 64)

  if (game.phase === 'ready') {
    ctx.font = '700 40px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.fillText('WAVE', CW / 2, CH / 2 - 52)
    ctx.font = '400 19px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fillText('Hold to climb · release to dive', CW / 2, CH / 2 - 16)
    ctx.fillText('Tap, click, or press space to start', CW / 2, CH / 2 + 84)
  }
  if (game.phase === 'dead') {
    ctx.font = '700 36px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.fillText('CRASHED', CW / 2, CH / 2 - 30)
    ctx.font = '400 18px sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fillText('Tap, click, or press space to retry', CW / 2, CH / 2 + 6)
  }
}

export default function Wave() {
  const canvasRef = useRef(null)
  const [initialBest] = useState(loadBest)
  const [initialGame] = useState(() => createGame(1, initialBest))
  const gameRef = useRef(initialGame)
  const particlesRef = useRef([])
  const shakeRef = useRef(0)
  const prevPhaseRef = useRef(initialGame.phase)
  const [ui, setUi] = useState(null)
  const uiKeyRef = useRef('')

  function syncUi(force = false) {
    const game = gameRef.current
    const key = `${scoreOf(game)}|${game.phase}|${game.best}`
    if (!force && key === uiKeyRef.current) return
    uiKeyRef.current = key
    setUi({ score: scoreOf(game), phase: game.phase, best: game.best })
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    drawWorld(canvas.getContext('2d'), gameRef.current, particlesRef.current, shakeRef.current)
  }

  function burst(x, y, count, colors) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const speed = 60 + Math.random() * 260
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        color: colors[Math.floor(Math.random() * colors.length)],
      })
    }
  }

  useEffect(() => {
    syncUi(true)
    draw()
    let raf = null
    let last = performance.now()
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const game = gameRef.current
      if (!document.hidden) {
        step(game, dt)
        if (game.phase === 'playing' && Math.random() < 0.85) {
          particlesRef.current.push({
            x: PLAYER_X - PLAYER_R,
            y: game.y + (Math.random() - 0.5) * 6,
            vx: -90 - Math.random() * 60,
            vy: (Math.random() - 0.5) * 40,
            r: 1.5 + Math.random() * 2.5,
            life: 0.35,
            maxLife: 0.35,
            color: Math.random() < 0.5 ? '#00e5ff' : '#7c4dff',
          })
        }
        if (prevPhaseRef.current === 'playing' && game.phase === 'dead') {
          burst(PLAYER_X, game.y, 42, ['#00e5ff', '#ffffff', '#7c4dff', '#ff5252'])
          shakeRef.current = 16
          try {
            localStorage.setItem(BEST_KEY, String(game.best))
          } catch {
            // storage unavailable; best still tracked for this visit
          }
        }
        prevPhaseRef.current = game.phase
      }
      shakeRef.current = Math.max(0, shakeRef.current - dt * 60)
      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.life -= dt
        particle.x += particle.vx * dt
        particle.y += particle.vy * dt
        particle.vy += 240 * dt
        return particle.life > 0 && particlesRef.current.length < 400
      })
      draw()
      syncUi()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.code === 'Space' || event.code === 'ArrowUp') {
        event.preventDefault()
        if (!event.repeat) press(gameRef.current)
      }
    }
    function onKeyUp(event) {
      if (event.code === 'Space' || event.code === 'ArrowUp') {
        event.preventDefault()
        release(gameRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  function onPointerDown(event) {
    canvasRef.current.setPointerCapture(event.pointerId)
    press(gameRef.current)
  }

  function onPointerUp() {
    release(gameRef.current)
  }

  function newGame() {
    gameRef.current = createGame((Math.random() * 1e9) | 0, gameRef.current.best)
    particlesRef.current = []
    shakeRef.current = 0
    prevPhaseRef.current = gameRef.current.phase
    syncUi(true)
    draw()
  }

  const statusText = ui?.phase === 'ready'
    ? 'Hold to climb, release to dive.'
    : ui?.phase === 'dead'
      ? `Crashed at ${ui.score}. Tap to retry instantly.`
      : 'Hold to climb · release to dive'

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <Link to="/games" className="back-link">
              ← Games
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              secret · games
            </p>
            <h1 className="page-title">Wave</h1>
            <p className="page-sub">
              Geometry Dash wave, endless. Hold to climb, release to dive.
              One input: mouse, touch, spacebar, or ↑. How far can you get?
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="carrom-game wave-game">
              <div className="carrom-top">
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Score</span>
                  <span className="carrom-stat-value">{ui?.score ?? 0}</span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Best</span>
                  <span className="carrom-stat-value">{ui?.best ?? 0}</span>
                </div>
                <button
                  type="button"
                  className="ttt-btn ttt-btn-small ttt-btn-alt"
                  onClick={newGame}
                >
                  Restart
                </button>
              </div>

              <div className="carrom-status" aria-live="polite">
                {statusText}
              </div>

              <canvas
                ref={canvasRef}
                className="wave-board"
                width={CW}
                height={CH}
                role="img"
                aria-label="Geometry Dash wave game. Hold to climb, release to dive. Dodge the blocks."
                onPointerDown={onPointerDown}
                onPointerMove={(event) => event.preventDefault()}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />

              <p className="carrom-rules">
                One button only: press and hold (mouse, touch, space, or ↑)
                to fly up, let go to fall. Thread the gaps, skim the rails,
                and don&apos;t touch anything. Speed keeps rising the longer
                you last — tap anywhere to restart instantly after a crash.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import {
  BASELINE_Y,
  BOARD_SIZE,
  PLAY_MAX,
  PLAY_MIN,
  POINTS,
  POCKETS,
  POCKET_R,
  activeCoins,
  anyMoving,
  chooseBotShot,
  createGame,
  placeStriker,
  resolveShot,
  shoot,
  step,
} from '../carrom/engine'

const U = 9 // canvas pixels per board unit (900x900 canvas)

function drawBaseline(ctx, side) {
  ctx.save()
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 1.6
  ctx.fillStyle = '#a63a2e'
  const at = (x, y) => [x * U, y * U]
  const line = (x1, y1, x2, y2) => {
    const [ax, ay] = at(x1, y1)
    const [bx, by] = at(x2, y2)
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.stroke()
  }
  const circle = (x, y) => {
    const [cx, cy] = at(x, y)
    ctx.beginPath()
    ctx.arc(cx, cy, 3.1 * U, 0, Math.PI * 2)
    ctx.fillStyle = '#f3e2b8'
    ctx.fill()
    ctx.lineWidth = 1.8
    ctx.strokeStyle = '#a63a2e'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, 0.7 * U, 0, Math.PI * 2)
    ctx.fillStyle = '#a63a2e'
    ctx.fill()
  }
  const arrow = (x, y, dx, dy) => {
    const len = 11
    const ex = x + dx * len
    const ey = y + dy * len
    line(x, y, ex, ey)
    const head = 2.4
    line(ex, ey, ex - dx * head + dy * head * 0.55, ey - dy * head - dx * head * 0.55)
    line(ex, ey, ex - dx * head - dy * head * 0.55, ey - dy * head + dx * head * 0.55)
  }

  const lo = PLAY_MIN + 18
  const hi = PLAY_MAX - 18
  if (side === 'bottom') {
    line(lo, BASELINE_Y[0], hi, BASELINE_Y[0])
    circle(lo, BASELINE_Y[0])
    circle(hi, BASELINE_Y[0])
    arrow(lo, BASELINE_Y[0], -0.707, -0.707)
    arrow(hi, BASELINE_Y[0], 0.707, -0.707)
  } else if (side === 'top') {
    line(lo, BASELINE_Y[1], hi, BASELINE_Y[1])
    circle(lo, BASELINE_Y[1])
    circle(hi, BASELINE_Y[1])
    arrow(lo, BASELINE_Y[1], -0.707, 0.707)
    arrow(hi, BASELINE_Y[1], 0.707, 0.707)
  } else if (side === 'left') {
    line(BASELINE_Y[1], lo, BASELINE_Y[1], hi)
    circle(BASELINE_Y[1], lo)
    circle(BASELINE_Y[1], hi)
    arrow(BASELINE_Y[1], lo, 0.707, -0.707)
    arrow(BASELINE_Y[1], hi, 0.707, 0.707)
  } else {
    line(BASELINE_Y[0], lo, BASELINE_Y[0], hi)
    circle(BASELINE_Y[0], lo)
    circle(BASELINE_Y[0], hi)
    arrow(BASELINE_Y[0], lo, -0.707, -0.707)
    arrow(BASELINE_Y[0], hi, -0.707, 0.707)
  }
  ctx.restore()
}

function drawBoard(ctx, game, aim) {
  ctx.clearRect(0, 0, BOARD_SIZE * U, BOARD_SIZE * U)

  // Wooden frame and playing surface.
  ctx.fillStyle = '#6e4525'
  ctx.fillRect(0, 0, BOARD_SIZE * U, BOARD_SIZE * U)
  const surface = ctx.createRadialGradient(
    450, 450, 80, 450, 450, 640,
  )
  surface.addColorStop(0, '#f2dda6')
  surface.addColorStop(1, '#e2b878')
  ctx.fillStyle = surface
  ctx.fillRect(PLAY_MIN * U, PLAY_MIN * U, (PLAY_MAX - PLAY_MIN) * U, (PLAY_MAX - PLAY_MIN) * U)

  // Centre circle and spot.
  ctx.strokeStyle = '#a63a2e'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(50 * U, 50 * U, 9 * U, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#a63a2e'
  ctx.beginPath()
  ctx.arc(50 * U, 50 * U, 1.9 * U, 0, Math.PI * 2)
  ctx.fill()

  // Baselines with base circles and pocket arrows.
  drawBaseline(ctx, 'bottom')
  drawBaseline(ctx, 'top')
  drawBaseline(ctx, 'left')
  drawBaseline(ctx, 'right')

  // Boundary.
  ctx.strokeStyle = '#4a3421'
  ctx.lineWidth = 2.5
  ctx.strokeRect(PLAY_MIN * U, PLAY_MIN * U, (PLAY_MAX - PLAY_MIN) * U, (PLAY_MAX - PLAY_MIN) * U)

  // Pockets.
  for (const pocket of POCKETS) {
    ctx.beginPath()
    ctx.arc(pocket.x * U, pocket.y * U, POCKET_R * U, 0, Math.PI * 2)
    ctx.fillStyle = '#171008'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#3a2a1c'
    ctx.stroke()
  }

  // Aim line.
  const striker = game.striker
  if (aim && striker.active && game.phase === 'place') {
    const len = (14 + aim.power * 26) * U
    ctx.save()
    ctx.setLineDash([8, 6])
    ctx.lineWidth = 2.5
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.beginPath()
    ctx.moveTo(striker.x * U, striker.y * U)
    ctx.lineTo(
      (striker.x + Math.cos(aim.angle) * len / U) * U,
      (striker.y + Math.sin(aim.angle) * len / U) * U,
    )
    ctx.stroke()
    ctx.restore()
  }

  // Pieces.
  for (const piece of game.pieces) {
    if (!piece.active) continue
    const x = piece.x * U
    const y = piece.y * U
    const r = piece.radius * U
    ctx.beginPath()
    ctx.arc(x + r * 0.18, y + r * 0.28, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(60,35,10,0.25)'
    ctx.fill()

    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle =
      piece.type === 'white' || piece.type === 'striker'
        ? '#f6ecd4'
        : piece.type === 'black'
          ? '#2e2320'
          : '#c9332b'
    ctx.fill()
    ctx.lineWidth = 1.6
    ctx.strokeStyle =
      piece.type === 'black' ? '#171008' : '#8a6d3f'
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fill()

    if (piece.type === 'striker') {
      ctx.beginPath()
      ctx.arc(x, y, r * 0.62, 0, Math.PI * 2)
      ctx.lineWidth = 2.4
      ctx.strokeStyle = '#a63a2e'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, y, r * 0.2, 0, Math.PI * 2)
      ctx.fillStyle = '#a63a2e'
      ctx.fill()
    }
    if (piece.type === 'queen') {
      ctx.beginPath()
      ctx.arc(x, y, r * 0.5, 0, Math.PI * 2)
      ctx.lineWidth = 1.8
      ctx.strokeStyle = '#f3e2b8'
      ctx.stroke()
    }
  }
}

export default function Carrom() {
  const canvasRef = useRef(null)
  const [initialGame] = useState(createGame)
  const gameRef = useRef(initialGame)
  const aimRef = useRef(null) // {angle, power} while aiming or bot lining up
  const dragRef = useRef(null) // {mode: 'place'|'aim', x, y}
  const rafRef = useRef(null)
  const lastTimeRef = useRef(0)
  const botTimersRef = useRef([])

  const [mode, setMode] = useState('bot')
  const [message, setMessage] = useState('Your break — drag the striker, then pull back to shoot.')
  const [power, setPower] = useState(0)
  const [ui, setUi] = useState(null)

  function syncUi() {
    const game = gameRef.current
    setUi({
      turn: game.turn,
      phase: game.phase,
      winner: game.winner,
      scores: [...game.scores],
      pendingQueen: game.pendingQueen,
      whiteLeft: activeCoins(game, 'white').length,
      blackLeft: activeCoins(game, 'black').length,
    })
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    drawBoard(canvas.getContext('2d'), gameRef.current, aimRef.current)
  }

  function stopAnimation() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
  }

  function startAnimation() {
    stopAnimation()
    lastTimeRef.current = performance.now()
    const frame = (now) => {
      const game = gameRef.current
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.033)
      lastTimeRef.current = now
      step(game, dt)
      draw()
      if (anyMoving(game)) {
        rafRef.current = requestAnimationFrame(frame)
      } else {
        rafRef.current = null
        const result = resolveShot(game)
        if (result) setMessage(result)
        syncUi()
        draw()
      }
    }
    rafRef.current = requestAnimationFrame(frame)
  }

  function reset(nextMode) {
    stopAnimation()
    for (const id of botTimersRef.current) clearTimeout(id)
    botTimersRef.current = []
    aimRef.current = null
    dragRef.current = null
    setPower(0)
    gameRef.current = createGame()
    setMessage(
      nextMode === 'bot'
        ? 'Your break — drag the striker, then pull back to shoot.'
        : 'White breaks — drag the striker, then pull back to shoot.',
    )
    syncUi()
    requestAnimationFrame(draw)
  }

  // Bot turns: line up, pause, shoot.
  useEffect(() => {
    const game = gameRef.current
    if (mode !== 'bot' || !ui) return
    if (game.phase !== 'place' || game.turn !== 1) return
    const first = setTimeout(() => {
      const shot = chooseBotShot(game)
      if (!shot) return
      placeStriker(game, shot.placementX)
      aimRef.current = { angle: shot.angle, power: shot.power }
      setMessage('Bot is lining up a shot…')
      draw()
      const second = setTimeout(() => {
        aimRef.current = null
        if (shoot(game, shot.angle, shot.power)) startAnimation()
      }, 650)
      botTimersRef.current.push(second)
    }, 450)
    botTimersRef.current.push(first)
    return () => {
      clearTimeout(first)
      for (const id of botTimersRef.current) clearTimeout(id)
      botTimersRef.current = []
    }
    // Runs whenever the mirrored UI snapshot changes (turn/phase/scores).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, ui])

  useEffect(() => {
    syncUi()
    requestAnimationFrame(draw)
    return () => stopAnimation()
  }, [])

  function pointerPos(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_SIZE,
    }
  }

  function isHumanTurn() {
    const game = gameRef.current
    return game.phase === 'place' && !(mode === 'bot' && game.turn === 1)
  }

  function onPointerDown(event) {
    if (!isHumanTurn()) return
    const pos = pointerPos(event)
    canvasRef.current.setPointerCapture(event.pointerId)
    const striker = gameRef.current.striker
    const nearStriker =
      Math.hypot(pos.x - striker.x, pos.y - striker.y) < 7
    dragRef.current = {
      mode: nearStriker ? 'place' : 'aim',
      angle: aimRef.current?.angle ?? -Math.PI / 2,
    }
    if (dragRef.current.mode === 'place') {
      placeStriker(gameRef.current, pos.x)
      draw()
    }
  }

  function onPointerMove(event) {
    const drag = dragRef.current
    if (!drag || !isHumanTurn()) return
    const pos = pointerPos(event)
    const game = gameRef.current
    if (drag.mode === 'place') {
      placeStriker(game, pos.x)
      draw()
      return
    }
    const pullX = game.striker.x - pos.x
    const pullY = game.striker.y - pos.y
    const pullLen = Math.hypot(pullX, pullY)
    if (pullLen > 1.5) drag.angle = Math.atan2(pullY, pullX)
    const power01 = Math.max(0, Math.min(1, (pullLen - 2) / 36))
    drag.power = power01
    aimRef.current = { angle: drag.angle, power: power01 }
    setPower(power01)
    draw()
  }

  function onPointerUp() {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || drag.mode !== 'aim') return
    aimRef.current = null
    setPower(0)
    if ((drag.power || 0) > 0.05 && isHumanTurn()) {
      if (shoot(gameRef.current, drag.angle, drag.power)) {
        setMessage('Striker away…')
        syncUi()
        startAnimation()
      }
    } else {
      draw()
    }
  }

  const turnName = ui?.turn === 1 ? 'Black' : 'White'
  const isBotTurn = mode === 'bot' && ui?.turn === 1 && ui?.phase === 'place'
  const statusText = ui?.winner !== null && ui?.winner !== undefined
    ? `${ui.winner === 0 ? 'White' : 'Black'} wins ${ui.scores[0]}-${ui.scores[1]}.`
    : isBotTurn
      ? 'Bot to shoot.'
      : ui?.phase === 'moving'
        ? 'Striker away…'
        : ui?.pendingQueen !== null && ui?.pendingQueen !== undefined
          ? `${turnName} must cover the queen: pocket a ${turnName.toLowerCase()} coin this shot.`
          : `${turnName} to shoot: slide the striker, then pull back and release.`
  const whiteName = mode === 'bot' ? 'White · you' : 'White · player 1'
  const blackName = mode === 'bot' ? 'Black · bot' : 'Black · player 2'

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
            <h1 className="page-title">Carrom</h1>
            <p className="page-sub">
              Pocket your coins (white 10 pts, black 5 pts) into the corner
              pockets. The red queen is worth {POINTS.queen} but only counts
              if you cover her by pocketing one of your coins on the next
              shot. Pocketing your own coin earns another shot; pocketing
              the striker is a foul.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="carrom-game">
              <div className="carrom-top">
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">{whiteName}</span>
                  <span className="carrom-stat-value">{ui?.scores[0] ?? 0}</span>
                  <span className="carrom-stat-sub">
                    {9 - (ui?.whiteLeft ?? 9)}/9 pocketed
                  </span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">{blackName}</span>
                  <span className="carrom-stat-value">{ui?.scores[1] ?? 0}</span>
                  <span className="carrom-stat-sub">
                    {9 - (ui?.blackLeft ?? 9)}/9 pocketed
                  </span>
                </div>
                <div className="carrom-controls">
                  <div className="chess-time-options" role="group" aria-label="Game mode">
                    <button
                      type="button"
                      className={`chess-time-btn${mode === 'local' ? ' selected' : ''}`}
                      onClick={() => {
                        setMode('local')
                        reset('local')
                      }}
                    >
                      2 players
                    </button>
                    <button
                      type="button"
                      className={`chess-time-btn${mode === 'bot' ? ' selected' : ''}`}
                      onClick={() => {
                        setMode('bot')
                        reset('bot')
                      }}
                    >
                      Vs bot
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={() => reset(mode)}
                  >
                    New game
                  </button>
                </div>
              </div>

              <div className="carrom-status" aria-live="polite">
                {statusText}
              </div>
              <div className="carrom-message">{message}</div>

              <canvas
                ref={canvasRef}
                className="carrom-board"
                width={900}
                height={900}
                role="img"
                aria-label="Carrom board. Drag the striker along the baseline, then pull back anywhere on the board and release to shoot."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />

              <div className="carrom-power-row">
                <span className="ttt-label">Power</span>
                <div className="carrom-power">
                  <div
                    className="carrom-power-fill"
                    style={{ width: `${Math.round(power * 100)}%` }}
                  />
                </div>
                <span className="carrom-power-value">
                  {Math.round(power * 100)}%
                </span>
              </div>

              <p className="carrom-rules">
                Drag the striker sideways along the baseline to position it,
                then pull back anywhere on the board like a slingshot and
                release to shoot. Foul (striker pocketed): coins from that
                shot come back and one of your pocketed coins is returned as
                a penalty. First to pocket all of their own coins wins.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import {
  BALL_R,
  FIELD_H,
  FIELD_W,
  GOAL_WIDTH,
  OPPONENT_R,
  PLAYER_R,
  WIN_SCORE,
  createGame,
  pointerDown,
  pointerMove,
  pointerUp,
  step,
} from '../soccer/engine'

const U = 9 // canvas pixels per pitch unit
const M = 28 // canvas margin for the goals
const CW = FIELD_W * U + M * 2
const CH = FIELD_H * U + M * 2
const X = (x) => M + x * U
const Y = (y) => M + y * U

function drawPitch(ctx, game) {
  ctx.clearRect(0, 0, CW, CH)
  ctx.fillStyle = '#256b34'
  ctx.fillRect(0, 0, CW, CH)

  // Striped grass.
  const bands = 14
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9c4c' : '#348a41'
    ctx.fillRect(X((FIELD_W / bands) * i), Y(0), (FIELD_W / bands) * U, FIELD_H * U)
  }

  // Goals in the margins.
  const goalTop = Y(FIELD_H / 2 - GOAL_WIDTH / 2)
  const goalHeight = GOAL_WIDTH * U
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 2
  for (const side of [0, 1]) {
    const gx = side === 0 ? M - 20 : X(FIELD_W)
    ctx.strokeRect(gx, goalTop, 20, goalHeight)
    ctx.beginPath()
    for (let i = 1; i < 5; i += 1) {
      ctx.moveTo(gx + (i * 20) / 5, goalTop)
      ctx.lineTo(gx + (i * 20) / 5 - 6, goalTop + goalHeight)
    }
    ctx.stroke()
  }

  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 3
  ctx.strokeRect(X(0), Y(0), FIELD_W * U, FIELD_H * U)
  ctx.beginPath()
  ctx.moveTo(X(FIELD_W / 2), Y(0))
  ctx.lineTo(X(FIELD_W / 2), Y(FIELD_H))
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), 9 * U, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), 4, 0, Math.PI * 2)
  ctx.fill()
  // Penalty boxes.
  ctx.strokeRect(X(0), Y(FIELD_H / 2 - 17), 16 * U, 34 * U)
  ctx.strokeRect(X(FIELD_W - 16), Y(FIELD_H / 2 - 17), 16 * U, 34 * U)

  // Goal posts.
  ctx.fillStyle = '#f5f5f5'
  for (const px of [0, FIELD_W]) {
    for (const py of [FIELD_H / 2 - GOAL_WIDTH / 2, FIELD_H / 2 + GOAL_WIDTH / 2]) {
      ctx.beginPath()
      ctx.arc(X(px), Y(py), 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Characters.
  const drawPlayer = (character, radius, jersey, carrying) => {
    const cx = X(character.x)
    const cy = Y(character.y)
    const r = radius * U
    ctx.beginPath()
    ctx.arc(cx + r * 0.15, cy + r * 0.3, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = jersey
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = carrying ? '#ffd84d' : 'rgba(255,255,255,0.9)'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + character.facing.x * r * 1.25, cy + character.facing.y * r * 1.25)
    ctx.lineWidth = 3.5
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'
    ctx.stroke()
  }
  drawPlayer(game.opponent, OPPONENT_R, '#d64541', game.ball.carriedBy === 'opponent')
  drawPlayer(game.player, PLAYER_R, '#2f6fed', game.ball.carriedBy === 'player')

  // Ball.
  const ball = game.ball
  const bx = X(ball.x)
  const by = Y(ball.y)
  const br = BALL_R * U
  ctx.beginPath()
  ctx.arc(bx + br * 0.2, by + br * 0.35, br, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(bx, by, br, 0, Math.PI * 2)
  ctx.fillStyle = '#f7f7f2'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#999'
  ctx.stroke()
  ctx.fillStyle = '#222'
  for (const [dx, dy] of [[0, 0], [-0.45, -0.3], [0.42, -0.35], [-0.3, 0.42], [0.4, 0.4]]) {
    ctx.beginPath()
    ctx.arc(bx + dx * br, by + dy * br, br * 0.22, 0, Math.PI * 2)
    ctx.fill()
  }

  if (game.phase === 'goal') {
    ctx.font = `700 ${6 * U}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.fillText('GOAL!', X(FIELD_W / 2), Y(FIELD_H / 2 - 12))
  }
}

export default function Soccer() {
  const canvasRef = useRef(null)
  const [initialGame] = useState(createGame)
  const gameRef = useRef(initialGame)
  const [ui, setUi] = useState(null)
  const [holding, setHolding] = useState(false)
  const uiKeyRef = useRef('')

  function syncUi(force = false) {
    const game = gameRef.current
    const key = `${game.scores.join('-')}|${game.phase}|${game.winner}`
    if (!force && key === uiKeyRef.current) return
    uiKeyRef.current = key
    setUi({
      scores: [...game.scores],
      phase: game.phase,
      winner: game.winner,
    })
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    drawPitch(canvas.getContext('2d'), gameRef.current)
  }

  useEffect(() => {
    syncUi(true)
    draw()
    let raf = null
    let last = performance.now()
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      step(gameRef.current, dt)
      draw()
      syncUi()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  function pointerPos(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (((event.clientX - rect.left) / rect.width) * CW - M) / U,
      y: (((event.clientY - rect.top) / rect.height) * CH - M) / U,
    }
  }

  function onPointerDown(event) {
    canvasRef.current.setPointerCapture(event.pointerId)
    const { x, y } = pointerPos(event)
    pointerDown(gameRef.current, x, y, performance.now() / 1000)
    setHolding(gameRef.current.holding)
  }

  function onPointerMove(event) {
    const { x, y } = pointerPos(event)
    pointerMove(gameRef.current, x, y, performance.now() / 1000)
  }

  function onPointerUp() {
    pointerUp(gameRef.current, performance.now() / 1000)
    setHolding(false)
  }

  function newGame() {
    gameRef.current = createGame()
    setHolding(false)
    syncUi(true)
    draw()
  }

  const statusText = ui?.winner
    ? ui.winner === 'player'
      ? `You win ${ui.scores[0]}-${ui.scores[1]}!`
      : `CPU wins ${ui.scores[1]}-${ui.scores[0]}.`
    : ui?.phase === 'goal'
      ? 'Goal! Resetting for kickoff…'
      : holding
        ? 'Steer into the ball, then release to shoot.'
        : 'Hold & drag to move · run into the ball to dribble · release to shoot'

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
            <h1 className="page-title">Soccer</h1>
            <p className="page-sub">
              Hold &amp; drag to move · run into the ball to dribble · release
              to shoot. Beat the CPU to {WIN_SCORE} goals.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="carrom-game soccer-game">
              <div className="carrom-top">
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">You</span>
                  <span className="carrom-stat-value">{ui?.scores[0] ?? 0}</span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">CPU</span>
                  <span className="carrom-stat-value">{ui?.scores[1] ?? 0}</span>
                </div>
                <button
                  type="button"
                  className="ttt-btn ttt-btn-small ttt-btn-alt"
                  onClick={newGame}
                >
                  New game
                </button>
              </div>

              <div className="carrom-status" aria-live="polite">
                {statusText}
              </div>

              <canvas
                ref={canvasRef}
                className="soccer-board"
                width={CW}
                height={CH}
                role="img"
                aria-label="Top-down soccer pitch. Hold and drag to move your player, run into the ball to dribble, release to shoot."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />

              <p className="carrom-rules">
                Press and hold, then drag: your player steers toward your
                pointer with a bit of weight. Touching the ball picks it up —
                it rides just ahead of you while you dribble. Let go to kick
                it in your drag direction, harder the bigger the flick. You
                attack the right-hand goal; the CPU chases the ball, carries
                it, and shoots at yours. First to {WIN_SCORE} wins.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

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
  VIEW_H,
  VIEW_W,
  WIN_SCORE,
  cameraTargetFor,
  clampCamera,
  createGame,
  pointerDown,
  pointerMove,
  pointerUp,
  step,
} from '../soccer/engine'

// The canvas shows a scrolling viewport (VIEW_W x VIEW_H world units,
// about a third of the pitch each way); the camera follows the player,
// clamped to the pitch edges so there is never void beyond the boundary.
const CW = 1001
const CH = 668
const SCALE = CW / VIEW_W // canvas pixels per world unit

function drawPitch(ctx, game, camera) {
  const viewX = camera.x - VIEW_W / 2
  const viewY = camera.y - VIEW_H / 2
  const X = (x) => (x - viewX) * SCALE
  const Y = (y) => (y - viewY) * SCALE

  ctx.clearRect(0, 0, CW, CH)
  ctx.fillStyle = '#256b34'
  ctx.fillRect(0, 0, CW, CH)

  // Striped grass across the visible slice (stable world-space bands).
  const bandW = 24
  const firstBand = Math.floor(viewX / bandW) - 1
  const lastBand = Math.floor((viewX + VIEW_W) / bandW) + 1
  for (let i = firstBand; i <= lastBand; i += 1) {
    ctx.fillStyle = ((i % 2) + 2) % 2 === 0 ? '#3d9c4c' : '#348a41'
    ctx.fillRect(X(i * bandW), Y(0), bandW * SCALE, FIELD_H * SCALE)
  }

  // Goals in the margins beyond each end line.
  const goalTop = FIELD_H / 2 - GOAL_WIDTH / 2
  const goalHeight = GOAL_WIDTH * SCALE
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 2
  for (const side of [0, 1]) {
    const gxUnits = side === 0 ? -2.4 : FIELD_W
    const gx = X(gxUnits)
    const gw = 2.4 * SCALE
    ctx.strokeRect(gx, Y(goalTop), gw, goalHeight)
    ctx.beginPath()
    for (let i = 1; i < 5; i += 1) {
      const lx = gx + (i * gw) / 5
      ctx.moveTo(lx, Y(goalTop))
      ctx.lineTo(lx - 6, Y(goalTop) + goalHeight)
    }
    ctx.stroke()
  }

  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 3
  ctx.strokeRect(X(0), Y(0), FIELD_W * SCALE, FIELD_H * SCALE)
  ctx.beginPath()
  ctx.moveTo(X(FIELD_W / 2), Y(0))
  ctx.lineTo(X(FIELD_W / 2), Y(FIELD_H))
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), 24 * SCALE, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), 4, 0, Math.PI * 2)
  ctx.fill()
  // Penalty boxes.
  ctx.strokeRect(X(0), Y(FIELD_H / 2 - 48), 44 * SCALE, 96 * SCALE)
  ctx.strokeRect(X(FIELD_W - 44), Y(FIELD_H / 2 - 48), 44 * SCALE, 96 * SCALE)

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
    const r = radius * SCALE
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
  const br = BALL_R * SCALE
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
    ctx.font = '700 48px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.fillText('GOAL!', CW / 2, CH / 2 - 40)
  }
}

export default function Soccer() {
  const canvasRef = useRef(null)
  const [initialGame] = useState(createGame)
  const gameRef = useRef(initialGame)
  const cameraRef = useRef(cameraTargetFor(initialGame))
  const prevPhaseRef = useRef(initialGame.phase)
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
    drawPitch(canvas.getContext('2d'), gameRef.current, cameraRef.current)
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
      step(game, dt)
      if (game.phase === 'playing') {
        if (prevPhaseRef.current === 'goal') {
          cameraRef.current = cameraTargetFor(game)
        } else {
          const target = cameraTargetFor(game)
          const blend = Math.min(1, dt * 4.5)
          cameraRef.current = {
            x: clampCamera(
              cameraRef.current.x + (target.x - cameraRef.current.x) * blend,
              FIELD_W,
              VIEW_W,
            ),
            y: clampCamera(
              cameraRef.current.y + (target.y - cameraRef.current.y) * blend,
              FIELD_H,
              VIEW_H,
            ),
          }
        }
      }
      prevPhaseRef.current = game.phase
      draw()
      syncUi()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  function pointerPos(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    const viewX = cameraRef.current.x - VIEW_W / 2
    const viewY = cameraRef.current.y - VIEW_H / 2
    return {
      x: viewX + (((event.clientX - rect.left) / rect.width) * CW) / SCALE,
      y: viewY + (((event.clientY - rect.top) / rect.height) * CH) / SCALE,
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
    cameraRef.current = cameraTargetFor(gameRef.current)
    prevPhaseRef.current = gameRef.current.phase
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
                aria-label="Top-down soccer pitch with a scrolling camera. Hold and drag to move your player, run into the ball to dribble, release to shoot."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />

              <p className="carrom-rules">
                Press and hold, then drag: your player steers toward your
                pointer with a bit of weight. Touching the ball picks it up —
                it rides just ahead of you while you dribble. Let go to kick
                it in your drag direction, harder the bigger the flick. The
                pitch is bigger than the screen and the camera follows you:
                you attack the far right-hand goal, the CPU chases the ball,
                carries it, and shoots at yours. First to {WIN_SCORE} wins.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

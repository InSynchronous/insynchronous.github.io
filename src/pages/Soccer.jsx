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
  offScreenIndicators,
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
  const bandW = 168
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
    const gxUnits = side === 0 ? -17 : FIELD_W
    const gx = X(gxUnits)
    const gw = 17 * SCALE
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
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), FIELD_H * 0.11 * SCALE, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.arc(X(FIELD_W / 2), Y(FIELD_H / 2), 4, 0, Math.PI * 2)
  ctx.fill()
  // Penalty boxes.
  const boxDepth = FIELD_W * 0.13
  const boxHeight = FIELD_H * 0.44
  ctx.strokeRect(X(0), Y(FIELD_H / 2 - boxHeight / 2), boxDepth * SCALE, boxHeight * SCALE)
  ctx.strokeRect(X(FIELD_W - boxDepth), Y(FIELD_H / 2 - boxHeight / 2), boxDepth * SCALE, boxHeight * SCALE)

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
  const drawPlayer = (character, radius, jersey, carrying, isControlled = false, isReceiver = false) => {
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
    if (isReceiver) {
      // Pulsing ring: the intended receiver running onto a pass.
      const pulse = 1 + Math.sin(Date.now() / 160) * 0.12
      ctx.beginPath()
      ctx.arc(cx, cy, (r + 9) * pulse, 0, Math.PI * 2)
      ctx.setLineDash([6, 5])
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#4ade80'
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (isControlled) {
      // Gold ring + bobbing arrow: this is the player you control.
      ctx.beginPath()
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#ffd84d'
      ctx.stroke()
      const bob = Math.sin(Date.now() / 220) * 3
      ctx.fillStyle = '#ffd84d'
      ctx.beginPath()
      ctx.moveTo(cx, cy - r - 12 + bob)
      ctx.lineTo(cx - 7, cy - r - 22 + bob)
      ctx.lineTo(cx + 7, cy - r - 22 + bob)
      ctx.closePath()
      ctx.fill()
    }
  }
  for (const member of game.humanTeam) {
    const controlled = member === game.controlled
    drawPlayer(
      member,
      PLAYER_R,
      controlled ? '#2f6fed' : '#62b6ff',
      game.ball.carriedBy === member,
      controlled,
      member === game.intendedReceiver && !game.ball.carriedBy,
    )
  }
  for (const opponent of game.opponents) {
    drawPlayer(
      opponent,
      OPPONENT_R,
      '#d64541',
      game.ball.carriedBy === opponent,
      false,
      opponent === game.intendedReceiver && !game.ball.carriedBy,
    )
  }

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

  // Off-screen indicators: attacking goal when out of view, and a loose
  // ball far from the camera, so you are never lost on the big pitch.
  {
    const indicators = offScreenIndicators(game, camera)
    const clampPx = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
    if (indicators.attackGoal) {
      const gy = clampPx(Y(FIELD_H / 2), 40, CH - 40)
      ctx.fillStyle = '#ffd84d'
      ctx.beginPath()
      ctx.moveTo(CW - 10, gy)
      ctx.lineTo(CW - 34, gy - 13)
      ctx.lineTo(CW - 34, gy + 13)
      ctx.closePath()
      ctx.fill()
      ctx.font = '700 15px sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText('GOAL', CW - 42, gy + 5)
    }
    if (indicators.looseBall) {
      const bx = clampPx(X(ball.x), 26, CW - 26)
      const by = clampPx(Y(ball.y), 26, CH - 26)
      const angle = Math.atan2(ball.y - camera.y, ball.x - camera.x)
      ctx.save()
      ctx.translate(bx, by)
      ctx.rotate(angle)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.moveTo(15, 0)
      ctx.lineTo(-10, -9)
      ctx.lineTo(-10, 9)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      ctx.beginPath()
      ctx.arc(bx, by, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#222222'
      ctx.stroke()
    }
  }

  // Minimap (fixed HUD element): whole pitch, goals, camera window,
  // every player, and the ball, so travel across the big world reads.
  {
    const mw = 262
    const mh = 132
    const mx = CW - mw - 14
    const my = 14
    const pad = 12
    const pw = mw - pad * 2
    const ph = mh - pad * 2
    const mapX = (x) => mx + pad + (x / FIELD_W) * pw
    const mapY = (y) => my + pad + (y / FIELD_H) * ph
    ctx.fillStyle = 'rgba(8, 18, 14, 0.72)'
    ctx.fillRect(mx, my, mw, mh)
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(mx, my, mw, mh)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.strokeRect(mx + pad, my + pad, pw, ph)
    ctx.beginPath()
    ctx.moveTo(mx + pad + pw / 2, my + pad)
    ctx.lineTo(mx + pad + pw / 2, my + pad + ph)
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(mx + pad - 2, my + pad + ph / 2 - 7, 4, 14)
    ctx.fillRect(mx + pad + pw - 2, my + pad + ph / 2 - 7, 4, 14)
    ctx.strokeStyle = 'rgba(255, 216, 77, 0.9)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(
      mapX(camera.x - VIEW_W / 2),
      mapY(camera.y - VIEW_H / 2),
      (VIEW_W / FIELD_W) * pw,
      (VIEW_H / FIELD_H) * ph,
    )
    const dot = (character, color, r, ring) => {
      ctx.beginPath()
      ctx.arc(mapX(character.x), mapY(character.y), r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      if (ring) {
        ctx.lineWidth = 1.5
        ctx.strokeStyle = '#ffffff'
        ctx.stroke()
      }
    }
    for (const member of game.humanTeam) {
      dot(member, '#62b6ff', 3.5, member === game.controlled)
    }
    for (const opponent of game.opponents) dot(opponent, '#ff5a52', 3.5, false)
    dot(game.controlled, '#2f6fed', 4.5, true)
    ctx.beginPath()
    ctx.arc(mapX(game.ball.x), mapY(game.ball.y), 2.6, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#222222'
    ctx.stroke()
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

  // Screen-space drag coordinates (canvas pixels): the drag vector from
  // the press point steers the controlled player, wherever you press.
  function pointerPos(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * CW,
      y: ((event.clientY - rect.top) / rect.height) * CH,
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

  const statusText = ui?.winner !== null && ui?.winner !== undefined
    ? ui.winner === 0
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
                Press anywhere and drag: your controlled player (gold ring)
                moves in the drag direction — a long drag sprints. Touching
                the ball picks it up and it rides just ahead of you; let go
                to kick or pass in the flick direction, harder the bigger
                the flick. Flick toward a teammate and they run onto the
                pass (green ring) — you instantly take control of them when
                they trap it. With a loose ball you always control the
                teammate nearest it. It is 7v7 on a pitch bigger than the
                screen: the camera leads ahead of your run toward the
                attack, with edge arrows to the goal and loose ball plus a
                minimap (top-right) so you never get lost. You attack the
                far right-hand goal. First to {WIN_SCORE} wins.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

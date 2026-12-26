import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/games.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'
import {
  CELL,
  COLS,
  FIELD_H,
  FIELD_W,
  PATH_WAYPOINTS,
  ROWS,
  SELL_REFUND_RATE,
  TOWER_TYPES,
  WIN_WAVE,
  continueEndless,
  createGame,
  isPathCell,
  placeTower,
  sellTowerAt,
  startWave,
  step,
  towerAt,
} from '../towerdefence/engine'

const TOWER_ORDER = ['dart', 'cannon', 'frost', 'sniper']
const ENEMY_COLORS = {
  normal: '#ef4444',
  runner: '#f97316',
  brute: '#7c3aed',
  boss: '#111827',
}

function drawWorld(ctx, game, hoverCell, selectedType, selectedId, time) {
  ctx.clearRect(0, 0, FIELD_W, FIELD_H)

  // Grass checkerboard.
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      ctx.fillStyle = (col + row) % 2 === 0 ? '#2f7d46' : '#2a7140'
      ctx.fillRect(col * CELL, row * CELL, CELL, CELL)
    }
  }

  // Path.
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#d9b77c'
  ctx.lineWidth = CELL * 0.86
  ctx.beginPath()
  PATH_WAYPOINTS.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  })
  ctx.stroke()
  ctx.strokeStyle = 'rgba(120,85,35,0.55)'
  ctx.lineWidth = 2
  ctx.setLineDash([10, 14])
  ctx.lineDashOffset = -time * 40
  ctx.beginPath()
  PATH_WAYPOINTS.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  })
  ctx.stroke()
  ctx.restore()

  // Spawn portal (left) and base (right).
  ctx.fillStyle = '#1f2937'
  ctx.fillRect(0, 72 - 26, 14, 52)
  ctx.fillStyle = '#a78bfa'
  ctx.fillRect(2, 72 - 20, 10, 40)
  ctx.fillStyle = '#334155'
  ctx.fillRect(FIELD_W - 26, 360 - 38, 26, 76)
  ctx.fillStyle = '#60a5fa'
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(FIELD_W - 26 + i * 9, 360 - 46, 6, 10)
  }
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 13px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('BASE', FIELD_W - 14, 360 + 4)

  // Placement ghost + range.
  if (hoverCell && (game.phase === 'build' || game.phase === 'wave')) {
    const { col, row } = hoverCell
    const spec = TOWER_TYPES[selectedType]
    const cx = (col + 0.5) * CELL
    const cy = (row + 0.5) * CELL
    const placeable =
      !isPathCell(col, row) && !towerAt(game, col, row) && game.gold >= spec.cost
    ctx.beginPath()
    ctx.arc(cx, cy, spec.range, 0, Math.PI * 2)
    ctx.fillStyle = placeable ? 'rgba(255,255,255,0.10)' : 'rgba(255,60,60,0.10)'
    ctx.fill()
    ctx.strokeStyle = placeable ? 'rgba(255,255,255,0.65)' : 'rgba(255,80,80,0.8)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.strokeStyle = placeable ? '#ffffff' : '#ff7070'
    ctx.lineWidth = 2
    ctx.strokeRect(col * CELL + 2, row * CELL + 2, CELL - 4, CELL - 4)
  }

  // Towers.
  for (const tower of game.towers) {
    const spec = TOWER_TYPES[tower.type]
    ctx.save()
    ctx.translate(tower.x, tower.y)
    if (tower.id === selectedId) {
      ctx.beginPath()
      ctx.arc(0, 0, spec.range, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.stroke()
    }
    // Base plate.
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(-CELL * 0.36, -CELL * 0.36, CELL * 0.72, CELL * 0.72)
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.strokeRect(-CELL * 0.36, -CELL * 0.36, CELL * 0.72, CELL * 0.72)

    if (tower.type === 'frost') {
      ctx.rotate(time * 0.9 + tower.id)
      ctx.fillStyle = spec.color
      ctx.beginPath()
      ctx.moveTo(0, -15)
      ctx.lineTo(10, 0)
      ctx.lineTo(0, 15)
      ctx.lineTo(-10, 0)
      ctx.closePath()
      ctx.fill()
    } else if (tower.type === 'sniper') {
      ctx.rotate(tower.angle)
      ctx.fillStyle = spec.color
      ctx.beginPath()
      ctx.moveTo(15, 0)
      ctx.lineTo(-10, -10)
      ctx.lineTo(-10, 10)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#e9d5ff'
      ctx.fillRect(6, -2, 20, 4)
    } else {
      ctx.rotate(tower.angle)
      ctx.fillStyle = spec.color
      if (tower.type === 'cannon') {
        ctx.fillRect(0, -7, 22, 14)
        ctx.beginPath()
        ctx.arc(0, 0, 12, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(4, -3, 18, 6)
        ctx.beginPath()
        ctx.arc(0, 0, 10, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  // Enemies.
  for (const enemy of game.enemies) {
    const color = ENEMY_COLORS[enemy.kind] || '#ef4444'
    ctx.beginPath()
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#0f172a'
    ctx.stroke()
    if (enemy.kind === 'boss') {
      ctx.fillStyle = '#fbbf24'
      ctx.beginPath()
      ctx.moveTo(enemy.x - 12, enemy.y - enemy.radius + 2)
      ctx.lineTo(enemy.x - 6, enemy.y - enemy.radius - 8)
      ctx.lineTo(enemy.x, enemy.y - enemy.radius + 2)
      ctx.lineTo(enemy.x + 6, enemy.y - enemy.radius - 8)
      ctx.lineTo(enemy.x + 12, enemy.y - enemy.radius + 2)
      ctx.closePath()
      ctx.fill()
    }
    if (game.time < enemy.slowUntil) {
      ctx.beginPath()
      ctx.arc(enemy.x, enemy.y, enemy.radius + 3, 0, Math.PI * 2)
      ctx.strokeStyle = '#93c5fd'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    if (enemy.hp < enemy.maxHp) {
      const w = Math.max(24, enemy.radius * 2)
      const fraction = Math.max(0, enemy.hp / enemy.maxHp)
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w, 5)
      ctx.fillStyle = fraction > 0.4 ? '#4ade80' : '#f87171'
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w * fraction, 5)
    }
  }

  // Projectiles.
  for (const projectile of game.projectiles) {
    const spec = TOWER_TYPES[projectile.fromType]
    const r =
      projectile.fromType === 'cannon' ? 6 : projectile.fromType === 'dart' ? 3.5 : 4.5
    ctx.beginPath()
    ctx.arc(projectile.x, projectile.y, r * 2.1, 0, Math.PI * 2)
    ctx.fillStyle = spec.color
    ctx.globalAlpha = 0.25
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(projectile.x, projectile.y, r, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(projectile.x, projectile.y, r * 0.55, 0, Math.PI * 2)
    ctx.fillStyle = spec.color
    ctx.fill()
  }

  if (game.phase === 'won') {
    ctx.fillStyle = 'rgba(8, 20, 12, 0.62)'
    ctx.fillRect(0, 0, FIELD_W, FIELD_H)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 42px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('VICTORY!', FIELD_W / 2, FIELD_H / 2 - 16)
    ctx.font = '400 19px sans-serif'
    ctx.fillText(`Wave ${WIN_WAVE} cleared — continue endless if you dare.`, FIELD_W / 2, FIELD_H / 2 + 22)
  }
  if (game.phase === 'over') {
    ctx.fillStyle = 'rgba(24, 8, 8, 0.62)'
    ctx.fillRect(0, 0, FIELD_W, FIELD_H)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 42px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('GAME OVER', FIELD_W / 2, FIELD_H / 2 - 16)
    ctx.font = '400 19px sans-serif'
    ctx.fillText(`You fell on wave ${game.wave} with ${game.kills} kills.`, FIELD_W / 2, FIELD_H / 2 + 22)
  }
}

export default function TowerDefence() {
  const canvasRef = useRef(null)
  const [initialGame] = useState(createGame)
  const gameRef = useRef(initialGame)
  const hoverRef = useRef(null)
  const selectedTypeRef = useRef('dart')
  const selectedIdRef = useRef(null)
  const pausedRef = useRef(false)
  const speedRef = useRef(1)
  const [selectedType, setSelectedType] = useState('dart')
  const [, setSelectedId] = useState(null)
  const [paused, setPaused] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [notice, setNotice] = useState('')
  const noticeTimerRef = useRef(null)
  const [ui, setUi] = useState(null)
  const uiKeyRef = useRef('')

  function syncUi(force = false) {
    const game = gameRef.current
    const key = [
      game.gold,
      game.lives,
      game.wave,
      game.phase,
      game.kills,
      game.enemies.length + game.spawnQueue.length,
      game.towers.length,
      selectedIdRef.current,
    ].join('|')
    if (!force && key === uiKeyRef.current) return
    uiKeyRef.current = key
    const selected = game.towers.find((t) => t.id === selectedIdRef.current)
    setUi({
      gold: game.gold,
      lives: game.lives,
      wave: game.wave,
      phase: game.phase,
      kills: game.kills,
      enemiesLeft: game.enemies.length + game.spawnQueue.length,
      selectedTower: selected
        ? { id: selected.id, type: selected.type, col: selected.col, row: selected.row, invested: selected.invested }
        : null,
    })
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    drawWorld(
      canvas.getContext('2d'),
      gameRef.current,
      hoverRef.current,
      selectedTypeRef.current,
      selectedIdRef.current,
      gameRef.current.time,
    )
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
      if (!pausedRef.current && !document.hidden) {
        const steps = speedRef.current
        for (let i = 0; i < steps; i += 1) step(game, dt)
      }
      draw()
      syncUi()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  function flashNotice(text) {
    setNotice(text)
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = setTimeout(() => setNotice(''), 1800)
  }

  function selectType(type) {
    selectedTypeRef.current = type
    setSelectedType(type)
  }

  function selectTower(id) {
    selectedIdRef.current = id
    setSelectedId(id)
    syncUi(true)
  }

  function cellFromEvent(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * FIELD_W
    const y = ((event.clientY - rect.top) / rect.height) * FIELD_H
    return { col: Math.floor(x / CELL), row: Math.floor(y / CELL), x, y }
  }

  function onPointerDown(event) {
    const game = gameRef.current
    if (game.phase === 'over' || game.phase === 'won') return
    const { col, row } = cellFromEvent(event)
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return

    const existing = towerAt(game, col, row)
    if (existing) {
      selectTower(existing.id)
      return
    }
    const placed = placeTower(game, selectedTypeRef.current, col, row)
    if (placed) {
      selectTower(placed.id)
      flashNotice(`${TOWER_TYPES[placed.type].label} placed.`)
    } else if (isPathCell(col, row)) {
      flashNotice('You cannot build on the path.')
    } else if (game.gold < TOWER_TYPES[selectedTypeRef.current].cost) {
      flashNotice('Not enough gold.')
    } else {
      flashNotice('Cannot place there.')
    }
    syncUi(true)
    draw()
  }

  function onPointerMove(event) {
    const { col, row } = cellFromEvent(event)
    const next =
      col >= 0 && col < COLS && row >= 0 && row < ROWS ? { col, row } : null
    const prev = hoverRef.current
    if (!prev || !next || prev.col !== next.col || prev.row !== next.row) {
      hoverRef.current = next
    }
  }

  function newGame() {
    gameRef.current = createGame()
    selectTower(null)
    pausedRef.current = false
    speedRef.current = 1
    setPaused(false)
    setSpeed(1)
    setNotice('')
    syncUi(true)
    draw()
  }

  function togglePause() {
    const next = !pausedRef.current
    pausedRef.current = next
    setPaused(next)
  }

  function toggleSpeed() {
    const next = speedRef.current === 1 ? 2 : 1
    speedRef.current = next
    setSpeed(next)
  }

  function onStartWave() {
    if (gameRef.current.phase === 'build') {
      startWave(gameRef.current)
      selectTower(null)
      syncUi(true)
      draw()
    }
  }

  function onContinueEndless() {
    if (continueEndless(gameRef.current)) {
      syncUi(true)
      draw()
    }
  }

  function onSellSelected() {
    const game = gameRef.current
    const tower = game.towers.find((t) => t.id === selectedIdRef.current)
    if (!tower) return
    const refund = sellTowerAt(game, tower.col, tower.row)
    if (refund > 0) flashNotice(`Sold for ${refund} gold.`)
    selectTower(null)
    syncUi(true)
    draw()
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.code === 'Space') {
        event.preventDefault()
        if (event.repeat) return
        const game = gameRef.current
        if (game.phase === 'build') onStartWave()
        else if (game.phase === 'won') onContinueEndless()
        else if (game.phase === 'over') newGame()
      } else if (event.code === 'KeyP') {
        togglePause()
      } else if (event.code.startsWith('Digit')) {
        const index = Number(event.code.slice(5)) - 1
        if (TOWER_ORDER[index]) selectType(TOWER_ORDER[index])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectedTower = ui?.selectedTower || null
  const spec = TOWER_TYPES[selectedType]
  const statusText = ui?.phase === 'over'
    ? `Game over on wave ${ui.wave}.`
    : ui?.phase === 'won'
      ? `Victory — wave ${WIN_WAVE} cleared!`
      : ui?.phase === 'wave'
        ? `Wave ${ui.wave} — ${ui.enemiesLeft} enemies left${paused ? ' (paused)' : ''}.`
        : `Build phase — place towers, then start wave ${ui ? ui.wave + 1 : 1}.`

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <Link to="/games/" className="back-link">
              ← Games
            </Link>
            <p className="kicker">
              <span className="kicker-rule" />
              secret · games
            </p>
            <h1 className="page-title">Tower Defence</h1>
            <p className="page-sub">
              Enemies march the dirt path from spawn to your base. Spend
              gold on towers off the path, pop waves before they leak, and
              hold the line to wave {WIN_WAVE}.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="carrom-game td-game">
              <div className="carrom-top">
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Gold</span>
                  <span className="carrom-stat-value">{ui?.gold ?? 0}</span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Lives</span>
                  <span className="carrom-stat-value">{ui?.lives ?? 0}</span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Wave</span>
                  <span className="carrom-stat-value">
                    {ui?.wave ?? 0}
                    {ui?.phase === 'build' && ui.wave > 0 ? ' ✓' : ''}
                  </span>
                </div>
                <div className="ttt-panel carrom-stat">
                  <span className="ttt-label">Kills</span>
                  <span className="carrom-stat-value">{ui?.kills ?? 0}</span>
                </div>
              </div>

              <div className="carrom-controls">
                <div className="chess-time-options" role="group" aria-label="Tower type">
                  {TOWER_ORDER.map((type) => {
                    const t = TOWER_TYPES[type]
                    return (
                      <button
                        key={type}
                        type="button"
                        className={`chess-time-btn${selectedType === type ? ' selected' : ''}`}
                        onClick={() => selectType(type)}
                      >
                        {t.label} · {t.cost}g
                      </button>
                    )
                  })}
                </div>
                <div className="td-actions">
                  {ui?.phase === 'won' ? (
                    <button type="button" className="ttt-btn ttt-btn-small" onClick={onContinueEndless}>
                      Continue endless
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ttt-btn ttt-btn-small"
                      onClick={onStartWave}
                      disabled={ui?.phase !== 'build'}
                    >
                      {ui?.phase === 'wave'
                        ? `Wave ${ui.wave} in progress…`
                        : `Start wave ${(ui?.wave ?? 0) + 1}`}
                    </button>
                  )}
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={togglePause}
                    disabled={ui?.phase !== 'wave'}
                  >
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={toggleSpeed}
                  >
                    {speed}× speed
                  </button>
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={newGame}
                  >
                    Restart
                  </button>
                </div>
              </div>

              <p className="td-selected-info">
                {selectedTower
                  ? `${TOWER_TYPES[selectedTower.type].label} at ${selectedTower.col},${selectedTower.row} — sell for ${Math.floor(selectedTower.invested * SELL_REFUND_RATE)}g.`
                  : `${spec.label}: ${spec.cost}g · range ${spec.range} · damage ${spec.damage} · ${spec.interval}s shots${spec.splash ? ` · splash ${spec.splash}` : ''}${spec.slowFactor ? ` · slows ${Math.round((1 - spec.slowFactor) * 100)}%` : ''}`}
                {notice ? ` ${notice}` : ''}
              </p>
              {selectedTower && (
                <button
                  type="button"
                  className="ttt-btn ttt-btn-small ttt-btn-alt"
                  onClick={onSellSelected}
                >
                  Sell {TOWER_TYPES[selectedTower.type].label} · +
                  {Math.floor(selectedTower.invested * SELL_REFUND_RATE)}g
                </button>
              )}

              <div className="carrom-status" aria-live="polite">
                {statusText}
              </div>

              <canvas
                ref={canvasRef}
                className="td-board"
                width={FIELD_W}
                height={FIELD_H}
                role="img"
                aria-label="Tower defence board. Click or tap a grid cell to place the selected tower. Towers cannot be built on the path."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerLeave={() => {
                  hoverRef.current = null
                }}
              />

              <p className="carrom-rules">
                Pick a tower (keys 1–4), click/tap a grass cell to build —
                not on the path. Dart is cheap and rapid, Cannon splashes
                groups, Frost slows enemies down, Sniper hits hard from
                far away. Click a placed tower to sell it for 70% back.
                Space starts the wave, P pauses. Survive wave {WIN_WAVE} to
                win, then keep going endless if you like.
              </p>
            </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </>
  )
}

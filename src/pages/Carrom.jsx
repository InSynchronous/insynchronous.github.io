import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../styles/games.css'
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
  applySnapshot,
  chooseBotShot,
  createGame,
  hitTestStriker,
  placeStriker,
  resolveShot,
  shoot,
  snapshotGame,
  step,
} from '../carrom/engine'

// Same PeerJS room-code pattern as tic-tac-toe/connect4/chess.
async function loadPeer() {
  const mod = await import('peerjs')
  return mod.default || mod.Peer
}

const ID_PREFIX = 'ahsan-carrom-'
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const PEER_OPTS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
    ],
  },
}

function makeCode() {
  let code = ''
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  for (const b of bytes) code += CODE_ALPHABET[b % CODE_ALPHABET.length]
  return code
}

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
  const accumRef = useRef(0)
  const peerRef = useRef(null)
  const connRef = useRef(null)
  const roleRef = useRef(null) // 'host' | 'guest' | null (ref for use in peer callbacks)
  const modeRef = useRef('bot')
  const lastSentPlaceRef = useRef(null)
  const lastSentAimRef = useRef(0)

  const [mode, setMode] = useState('bot') // bot | local | multi
  const [netPhase, setNetPhase] = useState('idle') // idle | hosting | joining | playing
  const [role, setRole] = useState(null) // 'host' | 'guest'
  const [code, setCode] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [netStatus, setNetStatus] = useState('')
  const [copied, setCopied] = useState(false)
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

  // Fixed-step simulation (120 steps/sec) so both browsers in a
  // multiplayer game execute the identical step sequence for a shot,
  // whatever their frame rate. The host then sends an authoritative
  // snapshot after resolving to reconcile any residual drift.
  function startAnimation() {
    stopAnimation()
    lastTimeRef.current = performance.now()
    accumRef.current = 0
    const FIXED = 1 / 120
    const frame = (now) => {
      const game = gameRef.current
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.1)
      lastTimeRef.current = now
      accumRef.current += dt
      let steps = 0
      while (accumRef.current >= FIXED && steps < 16) {
        step(game, FIXED)
        accumRef.current -= FIXED
        steps += 1
      }
      if (steps >= 16) accumRef.current = 0
      draw()
      if (anyMoving(game)) {
        rafRef.current = requestAnimationFrame(frame)
      } else {
        rafRef.current = null
        const result = resolveShot(game)
        if (result) setMessage(result)
        if (modeRef.current === 'multi' && roleRef.current === 'host') {
          connRef.current?.send({
            type: 'state',
            snapshot: snapshotGame(game),
            message: result,
          })
        }
        lastSentPlaceRef.current = null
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

  // ——— Peer-to-peer multiplayer (host is White, authoritative) ———

  function updateRole(next) {
    roleRef.current = next
    setRole(next)
  }

  function cleanupPeer() {
    connRef.current?.close()
    connRef.current = null
    peerRef.current?.destroy()
    peerRef.current = null
    updateRole(null)
    setNetPhase('idle')
  }

  function executeRemoteShot(msg) {
    const game = gameRef.current
    placeStriker(game, msg.x)
    aimRef.current = null
    setPower(0)
    if (shoot(game, msg.angle, msg.power)) {
      setMessage('Striker away…')
      syncUi()
      startAnimation()
    }
  }

  function handleNetData(raw) {
    let msg = raw
    if (typeof raw === 'string') {
      try {
        msg = JSON.parse(raw)
      } catch {
        return
      }
    }
    if (!msg || typeof msg !== 'object') return
    const game = gameRef.current
    const host = roleRef.current === 'host'

    if (msg.type === 'state' && !host) {
      stopAnimation()
      applySnapshot(game, msg.snapshot)
      aimRef.current = null
      setPower(0)
      lastSentPlaceRef.current = null
      if (msg.message) setMessage(msg.message)
      syncUi()
      draw()
    } else if (msg.type === 'shot') {
      const senderIndex = host ? 1 : 0
      if (msg.player !== senderIndex) return
      if (game.phase !== 'place' || game.turn !== msg.player) return
      executeRemoteShot(msg)
    } else if (msg.type === 'place' || msg.type === 'aim') {
      if (game.phase !== 'place' || game.turn !== msg.player) return
      if (msg.type === 'place') {
        placeStriker(game, msg.x)
      } else {
        aimRef.current =
          msg.power > 0 ? { angle: msg.angle, power: msg.power } : null
      }
      draw()
    } else if (msg.type === 'reset' && !host) {
      stopAnimation()
      applySnapshot(game, msg.snapshot)
      aimRef.current = null
      setPower(0)
      setMessage(msg.message || 'New game — White breaks.')
      syncUi()
      draw()
    } else if (msg.type === 'resetRequest' && host) {
      reset('local')
      connRef.current?.send({
        type: 'reset',
        snapshot: snapshotGame(gameRef.current),
        message: 'New game — White breaks.',
      })
    }
  }

  function wireConnection(conn, host) {
    connRef.current = conn
    conn.on('open', () => {
      updateRole(host ? 'host' : 'guest')
      setNetPhase('playing')
      setNetStatus('')
      gameRef.current = createGame()
      aimRef.current = null
      setPower(0)
      lastSentPlaceRef.current = null
      if (host) {
        setMessage('Friend joined — you break as White.')
        conn.send({
          type: 'state',
          snapshot: snapshotGame(gameRef.current),
          message: 'Connected — White breaks.',
        })
      } else {
        setMessage('Connected — waiting for White to break.')
      }
      syncUi()
      draw()
    })
    conn.on('data', handleNetData)
    conn.on('close', () => {
      stopAnimation()
      aimRef.current = null
      updateRole(null)
      setNetPhase('idle')
      setNetStatus('Opponent disconnected.')
      setMessage('Opponent left the game.')
    })
    conn.on('error', () => setNetStatus('Connection error. Try again.'))
  }

  async function createRoom() {
    peerRef.current?.destroy()
    const newCode = makeCode()
    const Peer = await loadPeer()
    const peer = new Peer(ID_PREFIX + newCode, PEER_OPTS)
    peerRef.current = peer
    setCode(newCode)
    setJoinCode('')
    setNetStatus('Waiting for your friend to join…')
    setNetPhase('hosting')

    peer.on('open', () => {
      setNetStatus('Room open — share the code.')
    })
    peer.on('connection', (conn) => {
      wireConnection(conn, true)
    })
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        createRoom()
        return
      }
      if (err.type === 'network' || err.type === 'server-error') {
        setNetStatus('Could not reach the free signaling service. Check your connection and retry.')
        setNetPhase('idle')
        return
      }
      setNetStatus(`Connection error: ${err.type}`)
    })
  }

  async function joinRoom() {
    const wanted = joinCode.trim().toLowerCase()
    if (wanted.length !== 6) {
      setNetStatus('Codes are 6 characters.')
      return
    }
    peerRef.current?.destroy()
    const Peer = await loadPeer()
    const peer = new Peer(PEER_OPTS)
    peerRef.current = peer
    setNetPhase('joining')
    setNetStatus('Connecting…')

    peer.on('open', () => {
      const conn = peer.connect(ID_PREFIX + wanted, { reliable: true })
      wireConnection(conn, false)
    })
    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        setNetStatus('No room with that code.')
      } else if (err.type === 'network' || err.type === 'server-error') {
        setNetStatus('Could not reach the free signaling service. Check your connection and retry.')
      } else {
        setNetStatus(`Connection error: ${err.type}`)
      }
      setNetPhase('idle')
    })
  }

  function cancelRoom() {
    cleanupPeer()
    setCode('')
    setNetStatus('')
  }

  function leaveRoom() {
    cleanupPeer()
    setCode('')
    setNetStatus('')
    reset('local')
    setMessage('You left the multiplayer game.')
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setNetStatus('Copy failed — select the code and copy manually.')
    }
  }

  function switchMode(next) {
    cleanupPeer()
    setNetStatus('')
    setCode('')
    setMode(next)
    modeRef.current = next
    reset(next)
  }

  function requestNewGame() {
    if (mode !== 'multi' || netPhase !== 'playing') {
      reset(mode)
      return
    }
    if (roleRef.current === 'host') {
      reset('local')
      connRef.current?.send({
        type: 'reset',
        snapshot: snapshotGame(gameRef.current),
        message: 'New game — White breaks.',
      })
    } else {
      connRef.current?.send({ type: 'resetRequest' })
      setMessage('New game requested — waiting for the host.')
    }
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
    return () => {
      stopAnimation()
      connRef.current?.close()
      peerRef.current?.destroy()
    }
  }, [])

  function pointerPos(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_SIZE,
    }
  }

  const myIndex = role === 'guest' ? 1 : 0

  function isHumanTurn() {
    const game = gameRef.current
    if (game.phase !== 'place') return false
    if (mode === 'bot') return game.turn === 0
    if (mode === 'multi') {
      return netPhase === 'playing' && game.turn === myIndex
    }
    return true
  }

  function onPointerDown(event) {
    if (!isHumanTurn()) return
    const pos = pointerPos(event)
    // A drag only ever starts on the striker itself (real radius plus a
    // small touch tolerance). Pressing anywhere else does nothing.
    if (!hitTestStriker(gameRef.current, pos.x, pos.y)) return
    canvasRef.current.setPointerCapture(event.pointerId)
    const game = gameRef.current
    dragRef.current = {
      mode: 'pending',
      startX: pos.x,
      startY: pos.y,
      angle:
        aimRef.current?.angle ??
        (game.turn === 0 ? -Math.PI / 2 : Math.PI / 2),
    }
  }

  function sendPlaceSync() {
    if (mode !== 'multi' || netPhase !== 'playing') return
    const x = gameRef.current.striker.x
    if (
      lastSentPlaceRef.current === null ||
      Math.abs(x - lastSentPlaceRef.current) > 0.5
    ) {
      lastSentPlaceRef.current = x
      connRef.current?.send({ type: 'place', player: myIndex, x })
    }
  }

  function onPointerMove(event) {
    const drag = dragRef.current
    if (!drag || !isHumanTurn()) return
    const pos = pointerPos(event)
    const game = gameRef.current
    if (drag.mode === 'pending') {
      // Movement decides the gesture: sliding along the baseline places
      // the striker; pulling off the baseline starts a pull-back aim.
      const offBaseline = Math.abs(pos.y - game.striker.y)
      if (offBaseline > 2) {
        drag.mode = 'aim'
      } else if (Math.abs(pos.x - drag.startX) > 1.5) {
        drag.mode = 'place'
      } else {
        return
      }
    }
    if (drag.mode === 'place') {
      if (Math.abs(pos.y - game.striker.y) > 3.5) {
        drag.mode = 'aim'
      } else {
        placeStriker(game, pos.x)
        sendPlaceSync()
        draw()
        return
      }
    }
    const pullX = game.striker.x - pos.x
    const pullY = game.striker.y - pos.y
    const pullLen = Math.hypot(pullX, pullY)
    if (pullLen > 1.5) drag.angle = Math.atan2(pullY, pullX)
    const power01 = Math.max(0, Math.min(1, (pullLen - 2) / 36))
    drag.power = power01
    aimRef.current = { angle: drag.angle, power: power01 }
    setPower(power01)
    if (mode === 'multi' && netPhase === 'playing') {
      const now = performance.now()
      if (now - lastSentAimRef.current > 60) {
        lastSentAimRef.current = now
        connRef.current?.send({
          type: 'aim',
          player: myIndex,
          angle: drag.angle,
          power: power01,
        })
      }
    }
    draw()
  }

  // A cancelled drag (pointercancel / OS interruption) never shoots:
  // clear the aim preview and tell the peer to clear theirs.
  function onPointerCancel() {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return
    aimRef.current = null
    setPower(0)
    if (mode === 'multi' && netPhase === 'playing') {
      connRef.current?.send({
        type: 'aim',
        player: myIndex,
        angle: drag.angle || 0,
        power: 0,
      })
    }
    draw()
  }

  function onPointerUp() {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag || drag.mode !== 'aim') return
    aimRef.current = null
    setPower(0)
    if ((drag.power || 0) > 0.05 && isHumanTurn()) {
      if (mode === 'multi' && netPhase === 'playing') {
        connRef.current?.send({
          type: 'shot',
          player: myIndex,
          x: gameRef.current.striker.x,
          angle: drag.angle,
          power: drag.power,
        })
      }
      if (shoot(gameRef.current, drag.angle, drag.power)) {
        setMessage('Striker away…')
        syncUi()
        startAnimation()
      }
    } else {
      if (mode === 'multi' && netPhase === 'playing') {
        connRef.current?.send({
          type: 'aim',
          player: myIndex,
          angle: drag.angle,
          power: 0,
        })
      }
      draw()
    }
  }

  const turnName = ui?.turn === 1 ? 'Black' : 'White'
  const isBotTurn = mode === 'bot' && ui?.turn === 1 && ui?.phase === 'place'
  const isMultiPlaying = mode === 'multi' && netPhase === 'playing'
  const queenCoverText =
    ui?.pendingQueen !== null && ui?.pendingQueen !== undefined
      ? `${turnName} must cover the queen: pocket a ${turnName.toLowerCase()} coin this shot.`
      : null
  const statusText = ui?.winner !== null && ui?.winner !== undefined
    ? `${ui.winner === 0 ? 'White' : 'Black'} wins ${ui.scores[0]}-${ui.scores[1]}.`
    : isBotTurn
      ? 'Bot to shoot.'
      : ui?.phase === 'moving'
        ? 'Striker away…'
        : isMultiPlaying
          ? ui.turn === myIndex
            ? queenCoverText ?? 'Your shot: slide the striker, then pull back and release.'
            : queenCoverText ?? `Waiting — ${turnName} to shoot.`
          : mode === 'multi'
            ? 'Multiplayer: host a room or join with a code.'
            : queenCoverText ??
              `${turnName} to shoot: slide the striker, then pull back and release.`
  const whiteName =
    mode === 'bot'
      ? 'White · you'
      : mode === 'multi'
        ? role === 'guest'
          ? 'White · friend'
          : 'White · you'
        : 'White · player 1'
  const blackName =
    mode === 'bot'
      ? 'Black · bot'
      : mode === 'multi'
        ? role === 'guest'
          ? 'Black · you'
          : 'Black · friend'
        : 'Black · player 2'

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
            <h1 className="page-title">Carrom</h1>
            <p className="page-sub">
              Pocket your coins (white 10 pts, black 5 pts) into the corner
              pockets. The red queen is worth {POINTS.queen} but only counts
              if you cover her by pocketing one of your coins on the next
              shot. Pocketing your own coin earns another shot; pocketing
              the striker is a foul. Play pass-and-play, against the bot, or
              peer-to-peer with a friend in another browser using a room code.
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
                      onClick={() => switchMode('local')}
                    >
                      2 players
                    </button>
                    <button
                      type="button"
                      className={`chess-time-btn${mode === 'bot' ? ' selected' : ''}`}
                      onClick={() => switchMode('bot')}
                    >
                      Vs bot
                    </button>
                    <button
                      type="button"
                      className={`chess-time-btn${mode === 'multi' ? ' selected' : ''}`}
                      onClick={() => switchMode('multi')}
                    >
                      Multiplayer
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-small ttt-btn-alt"
                    onClick={requestNewGame}
                  >
                    {isMultiPlaying && role === 'guest'
                      ? 'Ask for new game'
                      : 'New game'}
                  </button>
                  {isMultiPlaying && (
                    <>
                      <span className="ttt-role">
                        you are {myIndex === 0 ? 'white' : 'black'} · {role}
                      </span>
                      <button
                        type="button"
                        className="ttt-btn ttt-btn-small ttt-btn-alt"
                        onClick={leaveRoom}
                      >
                        Leave game
                      </button>
                    </>
                  )}
                </div>
              </div>

              {mode === 'multi' && netPhase === 'idle' && (
                <div className="ttt-lobby">
                  <div className="ttt-panel">
                    <h2 className="ttt-heading">Host a game</h2>
                    <p className="ttt-note">
                      You play White. Share the six-character room code with
                      your friend.
                    </p>
                    <button type="button" className="ttt-btn" onClick={createRoom}>
                      Create room
                    </button>
                  </div>
                  <div className="ttt-panel">
                    <h2 className="ttt-heading">Join a game</h2>
                    <p className="ttt-note">You play Black, from the top baseline.</p>
                    <input
                      className="ttt-input"
                      placeholder="room code"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      maxLength={6}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      className="ttt-btn ttt-btn-alt"
                      onClick={joinRoom}
                      disabled={joinCode.trim().length !== 6}
                    >
                      Join
                    </button>
                  </div>
                </div>
              )}

              {mode === 'multi' && netPhase === 'hosting' && (
                <div className="ttt-panel ttt-waiting">
                  <h2 className="ttt-heading">Room code</h2>
                  <div className="ttt-room">{code}</div>
                  <div className="ttt-actions">
                    <button type="button" className="ttt-btn ttt-btn-small" onClick={copyCode}>
                      {copied ? 'Copied' : 'Copy code'}
                    </button>
                    <button type="button" className="ttt-btn ttt-btn-small ttt-btn-alt" onClick={cancelRoom}>
                      Cancel
                    </button>
                  </div>
                  <p className="ttt-note">Waiting for your friend to join…</p>
                </div>
              )}

              {mode === 'multi' && netPhase === 'joining' && (
                <div className="ttt-panel ttt-waiting">
                  <h2 className="ttt-heading">Connecting…</h2>
                  <p className="ttt-note">Reaching the other browser through the signaling service.</p>
                  <button type="button" className="ttt-btn ttt-btn-small ttt-btn-alt" onClick={cancelRoom}>
                    Cancel
                  </button>
                </div>
              )}

              {mode === 'multi' && netStatus && (
                <p className="ttt-status">{netStatus}</p>
              )}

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
                aria-label="Carrom board. Press on the striker and drag sideways along the baseline to position it, then press the striker again and pull back like a slingshot, releasing to shoot."
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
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
                Press on the striker and drag sideways along the baseline
                to position it, then press the striker again and pull back
                like a slingshot, releasing to shoot. Drags only start on
                the striker itself. Foul (striker pocketed): coins from that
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

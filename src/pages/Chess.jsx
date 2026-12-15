import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import Peer from 'peerjs'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const ID_PREFIX = 'ahsan-chess-'
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1]
const GLYPHS = {
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
}
const PIECE_NAMES = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
}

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

const TIME_CONTROLS = [
  { id: 'none', label: 'No clock', base: 0, increment: 0 },
  { id: '1+0', label: '1+0', base: 60, increment: 0 },
  { id: '3+2', label: '3+2', base: 180, increment: 2 },
  { id: '5+0', label: '5+0', base: 300, increment: 0 },
  { id: '10+0', label: '10+0', base: 600, increment: 0 },
  { id: '15+10', label: '15+10', base: 900, increment: 10 },
]

const DEFAULT_TIME_CONTROL = TIME_CONTROLS[3]

const BOT_LEVELS = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
]

const BOT_THINK_MS = {
  easy: 650,
  medium: 1100,
  hard: 1900,
}

const OPENING_MOVES = new Set([
  'e4',
  'd4',
  'Nf3',
  'c4',
  'g3',
  'b3',
  'e5',
  'c5',
  'e6',
  'c6',
  'd5',
  'd6',
  'Nf6',
  'Nc6',
  'Nc3',
  'Bc4',
  'Bb5',
  'Bc5',
  'Be7',
  'd3',
  'c3',
  'O-O',
])

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
}
const MATE = 100000

function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -MATE : MATE
  if (game.isDraw()) return 0

  let score = 0
  let whiteBishops = 0
  let blackBishops = 0

  for (const row of game.board()) {
    for (const piece of row) {
      if (!piece) continue
      const sign = piece.color === 'w' ? 1 : -1
      const file = piece.square.charCodeAt(0) - 97
      const rank = Number(piece.square[1]) - 1
      const center = Math.abs(3.5 - file) + Math.abs(3.5 - rank)
      let bonus = 0

      if (piece.type === 'p') {
        bonus += (6 - center) * 2
        bonus += piece.color === 'w' ? (rank - 1) * 5 : (6 - rank) * 5
      } else if (piece.type === 'n' || piece.type === 'b') {
        bonus += (7 - center) * 3
      } else if (piece.type === 'r' || piece.type === 'q') {
        bonus += 7 - center
      }

      score += sign * (PIECE_VALUES[piece.type] + bonus)

      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops += 1
        else blackBishops += 1
      }
    }
  }

  if (whiteBishops >= 2) score += 25
  if (blackBishops >= 2) score -= 25
  return score
}

function moveOrderScore(move) {
  let score = 0
  if (move.captured) {
    score += PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece] / 10
  }
  if (move.promotion) score += PIECE_VALUES[move.promotion]
  if (move.san.includes('#')) score += 10000
  else if (move.san.includes('+')) score += 30
  return score
}

function search(game, depth, alpha, beta, deadline) {
  if (Date.now() > deadline) return evaluateBoard(game)
  if (game.isCheckmate()) return game.turn() === 'w' ? -MATE : MATE
  if (game.isDraw()) return 0
  if (depth === 0) return evaluateBoard(game)

  const moves = game.moves({ verbose: true })
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a))

  if (game.turn() === 'w') {
    let best = -Infinity
    for (const move of moves) {
      game.move({
        from: move.from,
        to: move.to,
        ...(move.promotion ? { promotion: move.promotion } : {}),
      })
      const score = search(game, depth - 1, alpha, beta, deadline)
      game.undo()
      if (score > best) best = score
      if (best > alpha) alpha = best
      if (alpha >= beta) break
    }
    return best
  }

  let best = Infinity
  for (const move of moves) {
    game.move({
      from: move.from,
      to: move.to,
      ...(move.promotion ? { promotion: move.promotion } : {}),
    })
    const score = search(game, depth - 1, alpha, beta, deadline)
    game.undo()
    if (score < best) best = score
    if (best < beta) beta = best
    if (alpha >= beta) break
  }
  return best
}

function chooseBotMove(game, level) {
  const moves = game.moves({ verbose: true })
  if (moves.length === 0) return null
  if (level === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)]
  }

  if (game.history().length < 8) {
    const book = moves.filter((move) => OPENING_MOVES.has(move.san))
    if (book.length > 0) {
      return book[Math.floor(Math.random() * book.length)]
    }
  }

  const depth = level === 'hard' ? 3 : 2
  const bot = game.turn()
  const deadline = Date.now() + (level === 'hard' ? 1200 : 350)
  let bestScore = bot === 'w' ? -Infinity : Infinity
  let best = []

  const ordered = [...moves].sort((a, b) => moveOrderScore(b) - moveOrderScore(a))
  for (const move of ordered) {
    game.move({
      from: move.from,
      to: move.to,
      ...(move.promotion ? { promotion: move.promotion } : {}),
    })
    const score = search(game, depth - 1, -Infinity, Infinity, deadline)
    game.undo()
    if (bot === 'w' ? score > bestScore : score < bestScore) {
      bestScore = score
      best = [move]
    } else if (score === bestScore) {
      best.push(move)
    }
  }

  return best[Math.floor(Math.random() * best.length)] || ordered[0]
}

function formatClock(ms) {
  if (ms == null) return '—'
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function nowMs() {
  return Date.now()
}

function makeCode() {
  let code = ''
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  for (const b of bytes) code += CODE_ALPHABET[b % CODE_ALPHABET.length]
  return code
}

function buildGame(moves) {
  const game = new Chess()
  for (const move of moves) {
    try {
      game.move({
        from: move.from,
        to: move.to,
        ...(move.promotion ? { promotion: move.promotion } : {}),
      })
    } catch {
      break
    }
  }
  return game
}

function findKing(game, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece && piece.type === 'k' && piece.color === color) {
        return piece.square
      }
    }
  }
  return null
}

function resultText(game, resigned, timeout) {
  if (resigned) {
    const winner = resigned === 'w' ? 'Black' : 'White'
    return `${resigned === 'w' ? 'White' : 'Black'} resigned. ${winner} wins.`
  }
  if (game.isCheckmate()) {
    return `${game.turn() === 'w' ? 'Black' : 'White'} wins by checkmate.`
  }
  if (timeout) {
    const winner = timeout.color === 'w' ? 'Black' : 'White'
    return `${timeout.color === 'w' ? 'White' : 'Black'} ran out of time. ${winner} wins.`
  }
  if (game.isStalemate()) return 'Draw by stalemate.'
  if (game.isThreefoldRepetition()) return 'Draw by threefold repetition.'
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material.'
  if (game.isDrawByFiftyMoves()) return 'Draw by fifty-move rule.'
  if (game.isDraw()) return 'Draw.'
  return null
}

export default function ChessGame() {
  const [moves, setMoves] = useState([])
  const [phase, setPhase] = useState('idle') // idle | hosting | joining | playing | local | bot
  const [code, setCode] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [role, setRole] = useState(null) // host | guest
  const [selected, setSelected] = useState(null)
  const [pendingPromotion, setPendingPromotion] = useState(null)
  const [resigned, setResigned] = useState(null) // 'w' | 'b'
  const [timeoutState, setTimeoutState] = useState(null) // { color }
  const [timeControl, setTimeControl] = useState(DEFAULT_TIME_CONTROL)
  const [clock, setClock] = useState(null) // { w, b, active, last }
  const [botLevel, setBotLevel] = useState('medium')
  const [botColor, setBotColor] = useState('b')
  const [botThinking, setBotThinking] = useState(false)

  const peerRef = useRef(null)
  const connRef = useRef(null)
  const roleRef = useRef(null)
  const movesRef = useRef([])
  const movesEndRef = useRef(null)
  const timeControlRef = useRef(DEFAULT_TIME_CONTROL)
  const clockRef = useRef(null)
  const makeMoveRef = useRef(null)
  const botThinkingRef = useRef(false)
  const leavingRef = useRef(false)

  const game = useMemo(() => buildGame(moves), [moves])
  const myColor =
    phase === 'bot'
      ? botColor === 'w'
        ? 'b'
        : 'w'
      : role === 'host'
        ? 'w'
        : role === 'guest'
          ? 'b'
          : null
  const isHost = role === 'host'
  const orientation =
    (phase === 'playing' || phase === 'bot') && myColor === 'b' ? 'b' : 'w'
  const gameOver = game.isGameOver() || !!resigned || !!timeoutState
  const isMyTurn =
    !gameOver &&
    (phase === 'local' ||
      (phase === 'bot' && myColor === game.turn()) ||
      (phase === 'playing' && myColor === game.turn()))
  const result = resultText(game, resigned, timeoutState)
  const checkSquare = game.isCheck() ? findKing(game, game.turn()) : null
  const lastMove = moves.length ? moves[moves.length - 1] : null
  const statusText =
    result ||
    (botThinking
      ? 'Bot is thinking…'
      : game.isCheck()
        ? 'Check.'
        : `${game.turn() === 'w' ? 'White' : 'Black'} to move`)

  const history = game.history()
  const moveRows = []
  for (let i = 0; i < history.length; i += 2) {
    moveRows.push({
      n: i / 2 + 1,
      w: history[i],
      b: history[i + 1] || '',
    })
  }

  const board = game.board()
  const rows =
    orientation === 'b'
      ? [...board].reverse().map((row) => [...row].reverse())
      : board
  const files = orientation === 'b' ? [...FILES].reverse() : FILES
  const ranks = orientation === 'b' ? [...RANKS].reverse() : RANKS
  const legalMoves = selected
    ? game.moves({ square: selected, verbose: true })
    : []
  const targets = new Map()
  for (const move of legalMoves) {
    if (!targets.has(move.to) || move.promotion) targets.set(move.to, move)
  }

  useEffect(() => {
    return () => {
      connRef.current?.close()
      peerRef.current?.destroy()
    }
  }, [])

  useEffect(() => {
    const el = movesEndRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [moves])

  useEffect(() => {
    if (phase !== 'playing' && phase !== 'local' && phase !== 'bot') return
    const initial = clockRef.current
    if (!initial || !initial.active || gameOver) return
    const id = setInterval(() => {
      const current = clockRef.current
      if (!current || !current.active) return
      const now = nowMs()
      const remaining = Math.max(0, current[current.active] - (now - current.last))
      if (remaining > 0) {
        const next = { ...current, [current.active]: remaining, last: now }
        clockRef.current = next
        setClock(next)
        return
      }

      const stopped = { ...current, [current.active]: 0, active: null, last: now }
      clockRef.current = stopped
      setClock(stopped)
      setTimeoutState({ color: current.active })
      if (phase === 'playing') {
        connRef.current?.send({ type: 'timeout', color: current.active })
      }
    }, 100)
    return () => clearInterval(id)
  }, [clock?.active, gameOver, phase])

  function initClock(tc) {
    if (!tc || tc.base === 0) {
      clockRef.current = null
      setClock(null)
      return
    }
    const next = {
      w: tc.base * 1000,
      b: tc.base * 1000,
      active: 'w',
      last: nowMs(),
    }
    clockRef.current = next
    setClock(next)
  }

  function resetGame(tc = timeControlRef.current) {
    movesRef.current = []
    setMoves([])
    setSelected(null)
    setPendingPromotion(null)
    setResigned(null)
    setTimeoutState(null)
    setBotThinking(false)
    botThinkingRef.current = false
    initClock(tc)
    setStatus('')
  }

  function beginGame(tc, nextPhase) {
    timeControlRef.current = tc
    setTimeControl(tc)
    resetGame(tc)
    setPhase(nextPhase)
  }

  function chooseTimeControl(tc) {
    timeControlRef.current = tc
    setTimeControl(tc)
  }

  function advanceClock(color) {
    const tc = timeControlRef.current
    if (!tc || tc.base === 0) return
    const current = clockRef.current
    if (!current) return
    const now = nowMs()
    const remaining = Math.max(0, current[color] - (now - current.last))
    const next = {
      ...current,
      [color]: remaining + tc.increment * 1000,
      active: color === 'w' ? 'b' : 'w',
      last: now,
    }
    clockRef.current = next
    setClock(next)
  }

  function makeMove(
    from,
    to,
    promotion,
    { send = false, remote = false, bot = false } = {},
  ) {
    const current = movesRef.current
    const probe = buildGame(current)
    if (probe.isGameOver()) return false
    if (
      !remote &&
      !bot &&
      (phase === 'playing' || phase === 'bot') &&
      probe.turn() !== myColor
    ) {
      return false
    }

    let move
    try {
      move = probe.move({
        from,
        to,
        ...(promotion ? { promotion } : {}),
      })
    } catch {
      setStatus(
        bot
          ? 'Bot move failed.'
          : remote
            ? 'Opponent sent an illegal move.'
            : 'Illegal move.',
      )
      return false
    }
    if (!move) return false

    const next = {
      from: move.from,
      to: move.to,
      ...(move.promotion ? { promotion: move.promotion } : {}),
    }
    movesRef.current = [...current, next]
    setMoves(movesRef.current)
    setSelected(null)
    setPendingPromotion(null)
    setStatus('')
    advanceClock(move.color)

    if (send && phase === 'playing') {
      connRef.current?.send({ type: 'move', ...next })
    }
    return true
  }

  useEffect(() => {
    makeMoveRef.current = makeMove
  })

  useEffect(() => {
    if (phase !== 'bot' || gameOver) return
    if (game.turn() !== botColor) return
    if (botThinkingRef.current) return

    botThinkingRef.current = true
    setBotThinking(true)
    const thinkFor = (BOT_THINK_MS[botLevel] || 900) + Math.floor(Math.random() * 350)
    const id = setTimeout(() => {
      try {
        const current = buildGame(movesRef.current)
        if (!current.isGameOver() && current.turn() === botColor) {
          const move = chooseBotMove(current, botLevel)
          if (move) {
            makeMoveRef.current(move.from, move.to, move.promotion, { bot: true })
          }
        }
      } finally {
        botThinkingRef.current = false
        setBotThinking(false)
      }
    }, thinkFor)

    return () => {
      clearTimeout(id)
      botThinkingRef.current = false
      setBotThinking(false)
    }
  }, [phase, gameOver, game, botColor, botLevel])

  function handleData(raw) {
    let msg = raw
    if (typeof raw === 'string') {
      try {
        msg = JSON.parse(raw)
      } catch {
        return
      }
    }
    if (!msg || typeof msg !== 'object') return

    if (msg.type === 'start') {
      const tc =
        TIME_CONTROLS.find((option) => option.id === msg.timeControl) ||
        TIME_CONTROLS[0]
      beginGame(tc, 'playing')
      return
    }
    if (msg.type === 'move') {
      makeMove(msg.from, msg.to, msg.promotion, { remote: true })
      return
    }
    if (msg.type === 'timeout') {
      if (msg.color === 'w' || msg.color === 'b') {
        const current = clockRef.current
        if (current) {
          const next = {
            ...current,
            [msg.color]: 0,
            active: null,
            last: nowMs(),
          }
          clockRef.current = next
          setClock(next)
        }
        setTimeoutState({ color: msg.color })
      }
      return
    }
    if (msg.type === 'reset') {
      resetGame()
      return
    }
    if (msg.type === 'resetRequest') {
      if (roleRef.current === 'host') {
        resetGame()
        connRef.current?.send({ type: 'reset' })
      }
      return
    }
    if (msg.type === 'resign') {
      if (msg.color === 'w' || msg.color === 'b') setResigned(msg.color)
    }
  }

  function wireConnection(conn, host) {
    connRef.current = conn
    const nextRole = host ? 'host' : 'guest'
    roleRef.current = nextRole
    setRole(nextRole)
    conn.on('open', () => {
      if (host) {
        const tc = timeControlRef.current
        beginGame(tc, 'playing')
        conn.send({ type: 'start', timeControl: tc.id })
      } else {
        setStatus('Starting…')
      }
    })
    conn.on('data', handleData)
    conn.on('close', () => {
      if (leavingRef.current) {
        leavingRef.current = false
        return
      }
      setStatus('Opponent disconnected.')
      setPhase('idle')
      setRole(null)
      roleRef.current = null
    })
    conn.on('error', () => setStatus('Connection error. Try again.'))
  }

  function createRoom() {
    peerRef.current?.destroy()
    leavingRef.current = false
    const newCode = makeCode()
    const peer = new Peer(ID_PREFIX + newCode, PEER_OPTS)
    peerRef.current = peer
    setCode(newCode)
    setJoinCode('')
    setStatus('Waiting for your friend to join…')
    setPhase('hosting')

    peer.on('open', () => setStatus('Room open — share the code.'))
    peer.on('connection', (conn) => wireConnection(conn, true))
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        createRoom()
        return
      }
      if (err.type === 'network' || err.type === 'server-error') {
        setStatus('Could not reach the free signaling service. Check your connection and retry.')
        setPhase('idle')
        return
      }
      setStatus(`Connection error: ${err.type}`)
    })
  }

  function joinRoom() {
    const wanted = joinCode.trim().toLowerCase()
    if (wanted.length !== 6) {
      setStatus('Codes are 6 characters.')
      return
    }
    peerRef.current?.destroy()
    leavingRef.current = false
    const peer = new Peer(PEER_OPTS)
    peerRef.current = peer
    setPhase('joining')
    setStatus('Connecting…')

    peer.on('open', () => {
      const conn = peer.connect(ID_PREFIX + wanted, { reliable: true })
      wireConnection(conn, false)
    })
    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        setStatus('No room with that code.')
      } else if (err.type === 'network' || err.type === 'server-error') {
        setStatus('Could not reach the free signaling service. Check your connection and retry.')
      } else {
        setStatus(`Connection error: ${err.type}`)
      }
      setPhase('idle')
    })
  }

  function cancelRoom() {
    peerRef.current?.destroy()
    peerRef.current = null
    roleRef.current = null
    setRole(null)
    setPhase('idle')
    setCode('')
    setStatus('')
    resetGame()
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setStatus('Copy failed — select the code and copy manually.')
    }
  }

  function onSquare(square) {
    if (phase !== 'local' && phase !== 'bot' && phase !== 'playing') return
    if (game.isGameOver() || resigned || timeoutState) return
    if (
      (phase === 'playing' || phase === 'bot') &&
      game.turn() !== myColor
    ) {
      return
    }

    if (selected === square) {
      setSelected(null)
      return
    }

    const piece = game.get(square)
    if (selected) {
      const move = game
        .moves({ square: selected, verbose: true })
        .find((candidate) => candidate.to === square)
      if (move) {
        if (move.promotion) {
          setPendingPromotion({ from: selected, to: square })
        } else {
          makeMove(selected, square, undefined, { send: phase === 'playing' })
        }
        return
      }
      if (piece && piece.color === game.turn()) {
        setSelected(square)
      } else {
        setSelected(null)
      }
      return
    }

    if (piece && piece.color === game.turn()) {
      setSelected(square)
    }
  }

  function choosePromotion(piece) {
    if (!pendingPromotion) return
    makeMove(pendingPromotion.from, pendingPromotion.to, piece, {
      send: phase === 'playing',
    })
  }

  function resign() {
    if (
      (phase !== 'playing' && phase !== 'bot') ||
      game.isGameOver() ||
      resigned ||
      timeoutState
    ) {
      return
    }
    if (!window.confirm('Resign this game?')) return
    setResigned(myColor)
    if (phase === 'playing') {
      connRef.current?.send({ type: 'resign', color: myColor })
    }
  }

  function rematch() {
    if (phase === 'local' || phase === 'bot') {
      resetGame()
      return
    }
    if (roleRef.current === 'host') {
      resetGame()
      connRef.current?.send({ type: 'reset' })
    } else {
      connRef.current?.send({ type: 'resetRequest' })
      setStatus('Rematch requested…')
    }
  }

  function startLocal() {
    beginGame(timeControlRef.current, 'local')
  }

  function startBotGame() {
    beginGame(timeControlRef.current, 'bot')
  }

  function leaveGame() {
    if (phase === 'playing') {
      leavingRef.current = true
      connRef.current?.close()
      peerRef.current?.destroy()
      connRef.current = null
      peerRef.current = null
      roleRef.current = null
      setRole(null)
    }
    resetGame()
    setPhase('idle')
    setStatus('')
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <p className="kicker">
              <span className="kicker-rule" />
              secret · games
            </p>
            <h1 className="page-title">Chess</h1>
            <p className="page-sub">
              Peer-to-peer chess with full legal move checking. Host a room,
              play a bot, or pass one screen back and forth. Pick a clock from
              bullet to rapid, or no clock. Castling, en passant, promotion,
              checkmate, stalemate, and draws are handled.
            </p>
          </Reveal>

          {phase === 'idle' && (
            <Reveal delay={0.08}>
              <div className="ttt-lobby chess-lobby">
                <div className="ttt-panel chess-time-panel">
                  <h2 className="ttt-heading">Time control</h2>
                  <p className="ttt-note">
                    Minutes + increment. The host picks for both players; local
                    and bot games use the same clock.
                  </p>
                  <div className="chess-time-options">
                    {TIME_CONTROLS.map((tc) => (
                      <button
                        key={tc.id}
                        type="button"
                        className={`chess-time-btn${timeControl.id === tc.id ? ' selected' : ''}`}
                        onClick={() => chooseTimeControl(tc)}
                      >
                        {tc.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Host a game</h2>
                  <p className="ttt-note">You get a six-character room code. You play white.</p>
                  <button type="button" className="ttt-btn" onClick={createRoom}>
                    Create room
                  </button>
                </div>
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Join a game</h2>
                  <p className="ttt-note">You play black. The host creates the room.</p>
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
                <div className="ttt-panel chess-bot-panel">
                  <h2 className="ttt-heading">Play a bot</h2>
                  <p className="ttt-note">
                    Pick a difficulty and a color. The bot uses the same legal
                    moves and its own clock.
                  </p>
                  <div className="chess-bot-options">
                    <div className="chess-bot-group">
                      <span className="ttt-label">Difficulty</span>
                      <div className="chess-time-options">
                        {BOT_LEVELS.map((level) => (
                          <button
                            key={level.id}
                            type="button"
                            className={`chess-time-btn${botLevel === level.id ? ' selected' : ''}`}
                            onClick={() => setBotLevel(level.id)}
                          >
                            {level.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="chess-bot-group">
                      <span className="ttt-label">You play</span>
                      <div className="chess-time-options">
                        <button
                          type="button"
                          className={`chess-time-btn${botColor === 'b' ? ' selected' : ''}`}
                          onClick={() => setBotColor('b')}
                        >
                          White
                        </button>
                        <button
                          type="button"
                          className={`chess-time-btn${botColor === 'w' ? ' selected' : ''}`}
                          onClick={() => setBotColor('w')}
                        >
                          Black
                        </button>
                      </div>
                    </div>
                  </div>
                  <button type="button" className="ttt-btn ttt-btn-alt" onClick={startBotGame}>
                    Start bot game
                  </button>
                </div>
                <div className="ttt-panel chess-local-panel">
                  <h2 className="ttt-heading">Play locally</h2>
                  <p className="ttt-note">
                    Pass one screen back and forth. Same legal moves, no room code.
                  </p>
                  <button type="button" className="ttt-btn ttt-btn-alt" onClick={startLocal}>
                    Start local game
                  </button>
                </div>
              </div>
            </Reveal>
          )}

          {phase === 'hosting' && (
            <Reveal delay={0.08}>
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
            </Reveal>
          )}

          {phase === 'joining' && (
            <Reveal delay={0.08}>
              <div className="ttt-panel ttt-waiting">
                <h2 className="ttt-heading">Connecting…</h2>
                <p className="ttt-note">Reaching the other browser through the signaling service.</p>
                <button type="button" className="ttt-btn ttt-btn-small ttt-btn-alt" onClick={cancelRoom}>
                  Cancel
                </button>
              </div>
            </Reveal>
          )}

          {(phase === 'playing' || phase === 'local' || phase === 'bot') && (
            <Reveal delay={0.08}>
              <div className="chess-layout">
                <div className="chess-board-area">
                  {timeControl.base > 0 && clock && (
                    <div className="chess-clockbar" aria-label="Chess clocks">
                      {['w', 'b'].map((color) => (
                        <div
                          key={color}
                          className={`chess-clock${!gameOver && clock.active === color ? ' active' : ''}`}
                        >
                          <span>{color === 'w' ? 'White' : 'Black'}</span>
                          <strong>{formatClock(clock[color])}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  <div
                    className={`chess-board chess-board-${orientation}`}
                    data-fen={game.fen()}
                    role="grid"
                    aria-label="Chess board"
                  >
                    {rows.map((row, r) =>
                      row.map((piece, c) => {
                        const file = files[c]
                        const rank = ranks[r]
                        const square = piece?.square || `${file}${rank}`
                        const target = targets.get(square)
                        const capture = !!(
                          target &&
                          (target.captured || target.flags.includes('e'))
                        )
                        const light = game.squareColor(square) === 'light'
                        const isSelected = selected === square
                        const isLast =
                          lastMove &&
                          (lastMove.from === square || lastMove.to === square)
                        const isCheck = checkSquare === square
                        const disabled = !isMyTurn || gameOver
                        const label = piece
                          ? `${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}`
                          : 'empty'

                        return (
                          <button
                            key={square}
                            type="button"
                            className={[
                              'chess-square',
                              light ? 'light' : 'dark',
                              isSelected ? 'selected' : '',
                              isLast ? 'last' : '',
                              isCheck ? 'check' : '',
                              target ? 'legal' : '',
                              capture ? 'capture' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            onClick={() => onSquare(square)}
                            disabled={disabled}
                            aria-label={`${square}, ${label}${
                              target ? ', legal move' : ''
                            }`}
                          >
                            {piece && (
                              <span className={`chess-piece ${piece.color}`} aria-hidden="true">
                                {GLYPHS[piece.type]}
                              </span>
                            )}
                            {c === 0 && (
                              <span className="chess-coord chess-coord-rank">{rank}</span>
                            )}
                            {r === 7 && (
                              <span className="chess-coord chess-coord-file">{file}</span>
                            )}
                          </button>
                        )
                      }),
                    )}
                  </div>

                  {pendingPromotion && (
                    <div className="chess-promotion" role="dialog" aria-label="Choose a promotion piece">
                      <p className="chess-promotion-title">Promote to</p>
                      <div className="chess-promotion-options">
                        {['q', 'r', 'b', 'n'].map((piece) => (
                          <button
                            key={piece}
                            type="button"
                            className="chess-promotion-btn"
                            onClick={() => choosePromotion(piece)}
                            aria-label={`Promote to ${PIECE_NAMES[piece]}`}
                          >
                            <span className={`chess-piece ${game.turn()}`} aria-hidden="true">
                              {GLYPHS[piece]}
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="ttt-btn ttt-btn-small ttt-btn-alt"
                        onClick={() => setPendingPromotion(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <aside className="chess-side">
                  <p className={`chess-status${result ? ' done' : ''}`} aria-live="polite">
                    {statusText}
                  </p>
                  <p className="chess-meta">
                    {phase === 'local'
                      ? 'local game · pass and play'
                      : phase === 'bot'
                        ? `bot · ${botLevel} · you are ${myColor === 'w' ? 'white' : 'black'}`
                        : `you are ${myColor === 'w' ? 'white' : 'black'} · ${role}`}
                    {timeControl.base > 0 ? ` · ${timeControl.label}` : ''}
                  </p>

                  <div className="chess-moves" ref={movesEndRef} aria-label="Move history">
                    {moveRows.length === 0 ? (
                      <p className="ttt-note">No moves yet.</p>
                    ) : (
                      moveRows.map((row) => (
                        <div className="chess-move-row" key={row.n}>
                          <span className="chess-move-num">{row.n}.</span>
                          <span>{row.w}</span>
                          <span>{row.b}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="chess-actions">
                    {(phase === 'playing' || phase === 'bot') && !result && (
                      <button
                        type="button"
                        className="ttt-btn ttt-btn-small ttt-btn-alt"
                        onClick={resign}
                      >
                        Resign
                      </button>
                    )}
                    <button type="button" className="ttt-btn ttt-btn-small" onClick={rematch}>
                      {phase === 'local' || phase === 'bot'
                        ? 'New game'
                        : isHost
                          ? 'Rematch'
                          : 'Ask for rematch'}
                    </button>
                    <button
                      type="button"
                      className="ttt-btn ttt-btn-small ttt-btn-alt"
                      onClick={leaveGame}
                    >
                      {phase === 'playing' ? 'Leave' : 'Lobby'}
                    </button>
                  </div>
                </aside>
              </div>
            </Reveal>
          )}

          {status && <p className="ttt-status">{status}</p>}
        </div>
      </main>
      <Footer />
    </>
  )
}

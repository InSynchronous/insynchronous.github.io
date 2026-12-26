import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import '../styles/games.css'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

async function loadPeer() {
  const mod = await import('peerjs')
  return mod.default || mod.Peer
}

const ID_PREFIX = 'ahsan-ttt-'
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

function winnerOf(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return null
}

export default function TicTacToe() {
  const [phase, setPhase] = useState('idle') // idle | hosting | joining | playing
  const [code, setCode] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [board, setBoard] = useState(Array(9).fill(''))
  const [myTurn, setMyTurn] = useState(false)
  const [result, setResult] = useState(null) // 'win' | 'lose' | 'draw'
  const [role, setRole] = useState(null) // 'host' | 'guest'

  const peerRef = useRef(null)
  const connRef = useRef(null)
  const isHost = role === 'host'
  const myMark = isHost ? 'X' : 'O'

  useEffect(() => {
    return () => {
      connRef.current?.close()
      peerRef.current?.destroy()
    }
  }, [])

  function resetBoard(hostStarts) {
    setBoard(Array(9).fill(''))
    setResult(null)
    setMyTurn(hostStarts)
  }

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

    if (msg.type === 'move') {
      setBoard((prev) => {
        if (prev[msg.i]) return prev
        const next = [...prev]
        next[msg.i] = msg.mark
        const w = winnerOf(next)
        if (w) setResult(w === myMark ? 'win' : 'lose')
        else if (next.every(Boolean)) setResult('draw')
        else setMyTurn(true)
        return next
      })
    }
    if (msg.type === 'reset' && !isHost) {
      resetBoard(true)
    }
    if (msg.type === 'resetRequest' && isHost) {
      resetBoard(true)
      connRef.current?.send({ type: 'reset' })
    }
  }

  function wireConnection(conn, host) {
    connRef.current = conn
    conn.on('open', () => {
      setRole(host ? 'host' : 'guest')
      setPhase('playing')
      setStatus('')
      resetBoard(host)
    })
    conn.on('data', handleData)
    conn.on('close', () => {
      setStatus('Opponent disconnected.')
      setPhase('idle')
      setRole(null)
    })
    conn.on('error', () => setStatus('Connection error. Try again.'))
  }

  async function createRoom() {
    peerRef.current?.destroy()
    const newCode = makeCode()
    const Peer = await loadPeer()
    const peer = new Peer(ID_PREFIX + newCode, PEER_OPTS)
    peerRef.current = peer
    setCode(newCode)
    setJoinCode('')
    setStatus('Waiting for your friend to join…')
    setPhase('hosting')

    peer.on('open', () => {
      setStatus('Room open — share the code.')
    })
    peer.on('connection', (conn) => {
      wireConnection(conn, true)
    })
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // code collision — grab another one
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

  async function joinRoom() {
    const wanted = joinCode.trim().toLowerCase()
    if (wanted.length !== 6) {
      setStatus('Codes are 6 characters.')
      return
    }
    peerRef.current?.destroy()
    const Peer = await loadPeer()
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
    setPhase('idle')
    setCode('')
    setStatus('')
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

  function play(i) {
    if (phase !== 'playing' || !myTurn || result || board[i]) return
    const next = [...board]
    next[i] = myMark
    setBoard(next)
    const w = winnerOf(next)
    if (w) setResult('win')
    else if (next.every(Boolean)) setResult('draw')
    else setMyTurn(false)
    connRef.current?.send({ type: 'move', i, mark: myMark })
  }

  function rematch() {
    if (isHost) {
      resetBoard(true)
      connRef.current?.send({ type: 'reset' })
    } else {
      connRef.current?.send({ type: 'resetRequest' })
      setStatus('Rematch requested…')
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
              secret · you found it
            </p>
            <h1 className="page-title">Tic-tac-toe</h1>
            <p className="page-sub">
              Peer-to-peer tic-tac-toe. One player hosts a room, the other
              types the six-character code. Moves go straight between browsers.
            </p>
          </Reveal>

          {phase === 'idle' && (
            <Reveal delay={0.08}>
              <div className="ttt-lobby">
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Host a game</h2>
                  <p className="ttt-note">You get a six-character room code.</p>
                  <button type="button" className="ttt-btn" onClick={createRoom}>
                    Create room
                  </button>
                </div>
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Join a game</h2>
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

          {phase === 'playing' && (
            <Reveal delay={0.08}>
              <div className="ttt-game">
                <div className={`ttt-turn${result ? ' done' : ''}`}>
                  {result
                    ? result === 'draw'
                      ? 'Draw.'
                      : result === 'win'
                        ? 'You win.'
                        : 'You lose.'
                    : myTurn
                      ? `Your move — ${myMark}`
                      : `Waiting — ${myMark === 'X' ? 'O' : 'X'} to move`}
                </div>
                <div className="ttt-board" role="grid" aria-label="Tic-tac-toe board">
                  {board.map((cell, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`ttt-cell${cell ? ` ttt-${cell.toLowerCase()}` : ''}`}
                      onClick={() => play(i)}
                      aria-label={`Square ${i + 1}${cell ? `, ${cell}` : ''}`}
                      disabled={!!cell || !myTurn || !!result}
                    >
                      {cell}
                    </button>
                  ))}
                </div>
                <div className="ttt-actions">
                  <button type="button" className="ttt-btn ttt-btn-small" onClick={rematch}>
                    {isHost ? 'Rematch' : 'Ask for rematch'}
                  </button>
                  <span className="ttt-role">
                    you are {myMark} · {isHost ? 'host' : 'guest'}
                  </span>
                </div>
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

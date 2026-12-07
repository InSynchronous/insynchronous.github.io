import { useEffect, useRef, useState } from 'react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Reveal from '../components/Reveal'

const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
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

function winnerOf(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return null
}

function encodeSignal(desc) {
  return btoa(JSON.stringify({ type: desc.type, sdp: desc.sdp }))
}

function decodeSignal(text) {
  const parsed = JSON.parse(atob(text.trim()))
  return { type: parsed.type, sdp: parsed.sdp }
}

function waitForIce(pc) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener('icegatheringstatechange', check)
      resolve()
    }
    const check = () => {
      if (pc.iceGatheringState === 'complete') done()
    }
    pc.addEventListener('icegatheringstatechange', check)
    setTimeout(done, 4000)
  })
}

export default function TicTacToe() {
  const [role, setRole] = useState(null) // 'host' | 'guest'
  const [phase, setPhase] = useState('idle') // idle | offerReady | answerReady | playing
  const [localCode, setLocalCode] = useState('')
  const [remoteCode, setRemoteCode] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [board, setBoard] = useState(Array(9).fill(''))
  const [myTurn, setMyTurn] = useState(false)
  const [result, setResult] = useState(null) // 'win' | 'lose' | 'draw'

  const pcRef = useRef(null)
  const dcRef = useRef(null)
  const isHost = role === 'host'
  const myMark = isHost ? 'X' : 'O'

  useEffect(() => {
    return () => {
      dcRef.current?.close()
      pcRef.current?.close()
    }
  }, [])

  function resetBoard(hostStarts) {
    setBoard(Array(9).fill(''))
    setResult(null)
    setMyTurn(hostStarts)
  }

  function wireChannel(dc, host) {
    dcRef.current = dc
    dc.onopen = () => {
      setPhase('playing')
      setStatus('')
      resetBoard(host)
    }
    dc.onmessage = (event) => {
      let msg
      try {
        msg = JSON.parse(event.data)
      } catch {
        return
      }
      if (msg.type === 'move') {
        setBoard((prev) => {
          if (prev[msg.i]) return prev
          const next = [...prev]
          next[msg.i] = msg.mark
          const w = winnerOf(next)
          if (w) setResult(w === (host ? 'X' : 'O') ? 'win' : 'lose')
          else if (next.every(Boolean)) setResult('draw')
          else setMyTurn(true)
          return next
        })
      }
      if (msg.type === 'reset' && !host) {
        resetBoard(true)
      }
      if (msg.type === 'resetRequest' && host) {
        resetBoard(true)
        dc.send(JSON.stringify({ type: 'reset' }))
      }
    }
  }

  async function hostGame() {
    setRole('host')
    setStatus('Creating offer…')
    try {
      const pc = new RTCPeerConnection(ICE)
      pcRef.current = pc
      const dc = pc.createDataChannel('game', { ordered: true })
      wireChannel(dc, true)
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') setStatus('Connection failed — try again.')
      }
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      await waitForIce(pc)
      setLocalCode(encodeSignal(pc.localDescription))
      setPhase('offerReady')
      setStatus('Send this offer to your friend, then paste their answer below.')
    } catch {
      setStatus('Could not create the offer. Your browser may block WebRTC.')
    }
  }

  async function acceptAnswer() {
    try {
      await pcRef.current.setRemoteDescription(decodeSignal(remoteCode))
      setStatus('Connecting…')
    } catch {
      setStatus('That answer code is malformed.')
    }
  }

  async function joinGame() {
    let desc
    try {
      desc = decodeSignal(remoteCode)
    } catch {
      setStatus('That offer code is malformed.')
      return
    }
    setRole('guest')
    setStatus('Creating answer…')
    try {
      const pc = new RTCPeerConnection(ICE)
      pcRef.current = pc
      pc.ondatachannel = (event) => wireChannel(event.channel, false)
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') setStatus('Connection failed — try again.')
      }
      await pc.setRemoteDescription(desc)
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      await waitForIce(pc)
      setLocalCode(encodeSignal(pc.localDescription))
      setPhase('answerReady')
      setStatus('Send this answer back to the host. The board unlocks once they connect.')
    } catch {
      setStatus('Could not create the answer. Check the offer code and try again.')
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(localCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setStatus('Copy failed — select the text and copy manually.')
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
    dcRef.current?.send(JSON.stringify({ type: 'move', i, mark: myMark }))
  }

  function rematch() {
    if (isHost) {
      resetBoard(true)
      dcRef.current?.send(JSON.stringify({ type: 'reset' }))
    } else {
      dcRef.current?.send(JSON.stringify({ type: 'resetRequest' }))
      setStatus('Rematch requested…')
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="wrap">
          <Reveal>
            <p className="kicker">
              <span className="kicker-rule" />
              secret · you found it
            </p>
            <h1 className="page-title">Tic-tac-toe</h1>
            <p className="page-sub">
              Peer-to-peer over WebRTC. No server, no accounts — the two
              browsers talk directly. Trade the codes below to connect.
            </p>
          </Reveal>

          {phase === 'idle' && (
            <Reveal delay={0.08}>
              <div className="ttt-lobby">
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Host a game</h2>
                  <p className="ttt-note">Creates an offer code you send to your friend.</p>
                  <button type="button" className="ttt-btn" onClick={hostGame}>
                    Create game
                  </button>
                </div>
                <div className="ttt-panel">
                  <h2 className="ttt-heading">Join with a code</h2>
                  <textarea
                    className="ttt-code"
                    placeholder="Paste the offer code here…"
                    value={remoteCode}
                    onChange={(e) => setRemoteCode(e.target.value)}
                    rows={4}
                  />
                  <button
                    type="button"
                    className="ttt-btn ttt-btn-alt"
                    onClick={joinGame}
                    disabled={!remoteCode.trim()}
                  >
                    Join
                  </button>
                </div>
              </div>
            </Reveal>
          )}

          {(phase === 'offerReady' || phase === 'answerReady') && (
            <Reveal delay={0.08}>
              <div className="ttt-stack">
                <label className="ttt-label" htmlFor="ttt-local">
                  Your code
                </label>
                <textarea id="ttt-local" className="ttt-code" readOnly value={localCode} rows={5} />
                <button type="button" className="ttt-btn ttt-btn-small" onClick={copyCode}>
                  {copied ? 'Copied' : 'Copy code'}
                </button>

                {phase === 'offerReady' && (
                  <>
                    <label className="ttt-label" htmlFor="ttt-remote">
                      Their answer code
                    </label>
                    <textarea
                      id="ttt-remote"
                      className="ttt-code"
                      placeholder="Paste the answer code here…"
                      value={remoteCode}
                      onChange={(e) => setRemoteCode(e.target.value)}
                      rows={5}
                    />
                    <button
                      type="button"
                      className="ttt-btn ttt-btn-alt"
                      onClick={acceptAnswer}
                      disabled={!remoteCode.trim()}
                    >
                      Connect
                    </button>
                  </>
                )}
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

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import {
  chooseBotMove,
  evaluateBoard,
  legalMoves,
} from '../src/chess/engine.js'

const KIWIPETE =
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'

test('evaluation is symmetric at the start and after 1.e4 e5', () => {
  assert.equal(evaluateBoard(new Chess()), 0)
  const game = new Chess()
  game.move('e4')
  game.move('e5')
  assert.equal(evaluateBoard(game), 0)
})

test('evaluation rewards a pawn push and penalizes missing a queen', () => {
  const pushed = new Chess()
  pushed.move('e4')
  assert.ok(evaluateBoard(pushed) > 0)

  const noWhiteQueen = new Chess(
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1',
  )
  assert.ok(evaluateBoard(noWhiteQueen) < -700)
})

test('internal move list matches chess.js verbose moves', () => {
  const fens = [
    KIWIPETE,
    '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', // en passant capture available
    '8/P7/8/8/8/8/k6K/8 w - - 0 1', // promotions
    'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', // castling
  ]
  const describe = (m) =>
    `${m.from}${m.to}${m.promotion || ''}:${m.piece}:${m.captured || ''}:${m.flags}`
  for (const fen of fens) {
    const game = new Chess(fen)
    assert.deepEqual(
      legalMoves(game).map(describe).sort(),
      game.moves({ verbose: true }).map(describe).sort(),
      fen,
    )
  }
})

test('bot finds mate in one', () => {
  const game = new Chess(
    'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
  )
  const move = chooseBotMove(game, 'hard')
  assert.equal(`${move.from}${move.to}`, 'h5f7')
})

test('bot captures a hanging queen', () => {
  const game = new Chess('4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1')
  const move = chooseBotMove(game, 'medium')
  assert.equal(`${move.from}${move.to}`, 'd1d5')
})

test('bot promotes to a queen', () => {
  // The b8 bishop captures the pawn next move, so promotion cannot wait.
  const game = new Chess('1b5k/P7/8/8/8/8/8/4K3 w - - 0 1')
  const move = chooseBotMove(game, 'medium')
  assert.equal(move.promotion, 'q')
})

test('bot saves a queen attacked by a rook', () => {
  // Rook on a2 attacks Qe2 along the rank and is defended by the b3 pawn,
  // so capturing it loses the queen; the queen must move somewhere safe.
  const fen = '6k1/8/8/8/8/1p6/r3Q2P/4K3 w - - 0 1'
  const game = new Chess(fen)
  const move = chooseBotMove(game, 'medium')
  assert.equal(move.from, 'e2')
  game.move({ from: move.from, to: move.to, promotion: move.promotion })
  const queenCaptures = game
    .moves({ verbose: true })
    .filter((m) => m.to === move.to && m.captured === 'q')
  assert.equal(queenCaptures.length, 0)
})

test('hard search respects its time budget on a complex position', () => {
  const game = new Chess(KIWIPETE)
  const stats = {}
  const move = chooseBotMove(game, 'hard', { stats })
  assert.ok(stats.elapsedMs < 1800, `took ${stats.elapsedMs}ms`)
  assert.ok(stats.depth >= 3, `only completed depth ${stats.depth}`)
  assert.ok(
    game.moves({ verbose: true }).some(
      (m) =>
        m.from === move.from &&
        m.to === move.to &&
        (m.promotion || null) === (move.promotion || null),
    ),
    'returned move must be legal',
  )
})

test('search leaves the game position and history unchanged, even on timeout', () => {
  const game = new Chess(KIWIPETE)
  const fenBefore = game.fen()
  const historyBefore = game.history().length
  chooseBotMove(game, 'hard', { timeMs: 1 })
  assert.equal(game.fen(), fenBefore)
  assert.equal(game.history().length, historyBefore)
  chooseBotMove(game, 'hard')
  assert.equal(game.fen(), fenBefore)
  assert.equal(game.history().length, historyBefore)
})

test('easy still plays a legal move', () => {
  const game = new Chess(KIWIPETE)
  const original = Math.random
  Math.random = () => 0.999
  try {
    const move = chooseBotMove(game, 'easy')
    assert.ok(
      game.moves({ verbose: true }).some(
        (m) => m.from === move.from && m.to === move.to,
      ),
    )
  } finally {
    Math.random = original
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  POINTS,
  STRIKER_HIT_TOLERANCE,
  STRIKER_R,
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
} from '../src/carrom/engine.js'

function runUntilStopped(game) {
  let t = 0
  while (anyMoving(game) && t < 15) {
    step(game, 1 / 60)
    t += 1 / 60
  }
  return t
}

// Drive a coin at (x, y) into the top-left pocket: place the striker on
// the line through the ghost-ball position and shoot straight up.
function pocketTopLeft(game, coin) {
  coin.x = 30
  coin.y = 30
  placeStriker(game, 33)
  shoot(game, -Math.PI / 2, 0.45)
  runUntilStopped(game)
}

test('new game has the standard arrangement and white to break', () => {
  const game = createGame()
  assert.equal(activeCoins(game, 'white').length, 9)
  assert.equal(activeCoins(game, 'black').length, 9)
  assert.equal(activeCoins(game, 'queen').length, 1)
  assert.equal(game.turn, 0)
  assert.equal(game.phase, 'place')
  const queen = game.pieces.find((p) => p.type === 'queen')
  assert.equal(queen.x, 50)
  assert.equal(queen.y, 50)
})

test('striker placement is clamped to the baseline segment', () => {
  const game = createGame()
  placeStriker(game, 5)
  assert.equal(game.striker.x, 27)
  placeStriker(game, 95)
  assert.equal(game.striker.x, 73)
  placeStriker(game, 50)
  assert.equal(game.striker.y, 81)
})

test('a shoot drag can only start on the striker (radius plus tolerance)', () => {
  const game = createGame()
  const { x, y } = game.striker
  assert.ok(hitTestStriker(game, x, y), 'dead centre hits')
  assert.ok(hitTestStriker(game, x + STRIKER_R, y), 'on the rim hits')
  assert.ok(
    hitTestStriker(game, x + STRIKER_R + STRIKER_HIT_TOLERANCE - 0.01, y),
    'within the small touch tolerance hits',
  )
  assert.ok(
    !hitTestStriker(game, x + STRIKER_R + STRIKER_HIT_TOLERANCE + 0.5, y),
    'beyond the tolerance misses',
  )
  assert.ok(!hitTestStriker(game, 50, 50), 'board centre does not start a drag')
  assert.ok(!hitTestStriker(game, x, y - 10), 'above the striker does not start a drag')
})

test('hit test follows the striker after placement', () => {
  const game = createGame()
  placeStriker(game, 65)
  assert.ok(hitTestStriker(game, 65, game.striker.y))
  assert.ok(!hitTestStriker(game, 50, game.striker.y))
})

test('coins collide and transfer momentum', () => {
  const game = createGame()
  const coin = game.pieces.find((p) => p.type === 'white')
  coin.x = 50
  coin.y = 40
  placeStriker(game, 50)
  shoot(game, -Math.PI / 2, 0.4)
  for (let i = 0; i < 90 && coin.vx === 0 && coin.vy === 0; i += 1) {
    step(game, 1 / 60)
  }
  assert.ok(Math.hypot(coin.vx, coin.vy) > 0, 'coin should be moving after the hit')
})

test('coins bounce off cushions instead of leaving the board', () => {
  const game = createGame()
  const coin = game.pieces.find((p) => p.type === 'white')
  coin.x = 50
  coin.y = 20
  coin.vx = 0
  coin.vy = -90
  game.phase = 'moving'
  game.shot = { player: 0, pocketed: [], strikerPocketed: false }
  runUntilStopped(game)
  assert.ok(coin.active)
  assert.ok(coin.y > 8 && coin.y < 92)
})

test('pocketing your own coin scores points and keeps the turn', () => {
  const game = createGame()
  const coin = game.pieces.find((p) => p.type === 'white')
  pocketTopLeft(game, coin)
  assert.ok(game.shot.pocketed.includes(coin))
  const message = resolveShot(game)
  assert.match(message, /shoot again/)
  assert.equal(game.scores[0], POINTS.white)
  assert.equal(game.turn, 0)
  assert.equal(game.phase, 'place')
})

test('a shot with no coins pocketed passes the turn', () => {
  const game = createGame()
  placeStriker(game, 50)
  shoot(game, -Math.PI / 2, 0.12)
  runUntilStopped(game)
  resolveShot(game)
  assert.equal(game.turn, 1)
  assert.equal(game.striker.y, 19)
})

test('queen must be covered on the next shot or she returns', () => {
  const game = createGame()
  const queen = game.pieces.find((p) => p.type === 'queen')
  pocketTopLeft(game, queen)
  let message = resolveShot(game)
  assert.match(message, /cover her/)
  assert.equal(game.pendingQueen, 0)
  assert.equal(game.turn, 0)
  assert.equal(game.scores[0], 0)

  const coin = game.pieces.find((p) => p.type === 'white')
  pocketTopLeft(game, coin)
  message = resolveShot(game)
  assert.match(message, /Queen covered/)
  assert.equal(game.pendingQueen, null)
  assert.equal(game.scores[0], POINTS.white + POINTS.queen)
})

test('uncovered queen returns to the centre', () => {
  const game = createGame()
  const queen = game.pieces.find((p) => p.type === 'queen')
  pocketTopLeft(game, queen)
  resolveShot(game)
  placeStriker(game, 50)
  shoot(game, Math.PI / 2, 0.05) // weak shot straight down the middle, pockets nothing new
  runUntilStopped(game)
  const message = resolveShot(game)
  assert.match(message, /returns to the centre/)
  assert.ok(queen.active)
  assert.equal(game.pendingQueen, null)
})

test('pocketing the striker is a foul with a returned coin penalty', () => {
  const game = createGame()
  const coin = game.pieces.find((p) => p.type === 'white')
  pocketTopLeft(game, coin)
  resolveShot(game)
  assert.equal(game.scores[0], POINTS.white)

  // Aim the striker itself into the top-left pocket.
  game.striker.x = 20
  game.striker.y = 40
  shoot(game, Math.atan2(8 - 40, 8 - 20), 0.4)
  runUntilStopped(game)
  assert.equal(game.shot.strikerPocketed, true)
  const message = resolveShot(game)
  assert.match(message, /Foul/)
  assert.equal(game.scores[0], 0, 'the pocketed coin comes back as penalty')
  assert.ok(coin.active)
  assert.equal(game.turn, 1)
  assert.ok(game.striker.active, 'striker returns for the next shot')
})

test('bot shot has a legal placement and finite angle/power', () => {
  const game = createGame()
  game.turn = 1
  placeStriker(game, 50)
  const original = Math.random
  Math.random = () => 0.5
  try {
    const shot = chooseBotShot(game)
    assert.ok(shot.placementX >= 27 && shot.placementX <= 73)
    assert.ok(Number.isFinite(shot.angle))
    assert.ok(shot.power > 0 && shot.power <= 1)
  } finally {
    Math.random = original
  }
})

test('snapshot round-trip restores an identical game for peer sync', () => {
  const game = createGame()
  const coin = game.pieces.find((p) => p.type === 'white')
  pocketTopLeft(game, coin)
  resolveShot(game)

  const restored = createGame()
  applySnapshot(restored, snapshotGame(game))
  assert.deepEqual(restored.scores, game.scores)
  assert.equal(restored.turn, game.turn)
  assert.equal(restored.phase, game.phase)
  assert.equal(activeCoins(restored, 'white').length, activeCoins(game, 'white').length)
  for (const piece of game.pieces) {
    const copy = restored.pieces.find((p) => p.id === piece.id)
    assert.equal(copy.x, piece.x)
    assert.equal(copy.y, piece.y)
    assert.equal(copy.active, piece.active)
  }
})

test('the same shot simulates identically on two clients (fixed-step sync)', () => {
  const playBreak = () => {
    const game = createGame()
    placeStriker(game, 42)
    shoot(game, -Math.PI / 2 + 0.15, 0.65)
    let t = 0
    while (anyMoving(game) && t < 15) {
      step(game, 1 / 120)
      t += 1 / 120
    }
    resolveShot(game)
    return game
  }
  const a = playBreak()
  const b = playBreak()
  assert.deepEqual(
    b.pieces.map((p) => [p.x, p.y, p.active]),
    a.pieces.map((p) => [p.x, p.y, p.active]),
  )
  assert.deepEqual(b.scores, a.scores)
  assert.equal(b.turn, a.turn)
})

test('clearing your own coins wins the game', () => {
  const game = createGame()
  const whites = game.pieces.filter((p) => p.type === 'white')
  for (const coin of whites.slice(1)) {
    coin.active = false
    game.pocketedBy[0].push(coin)
    game.scores[0] += POINTS.white
  }
  pocketTopLeft(game, whites[0])
  resolveShot(game)
  assert.equal(game.phase, 'over')
  assert.equal(game.winner, 0)
})

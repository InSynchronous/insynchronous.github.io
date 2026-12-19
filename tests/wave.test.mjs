import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PLAYER_X,
  VIEW_H,
  VIEW_W,
  createGame,
  press,
  release,
  scoreOf,
  step,
} from '../src/wave/engine.js'

function stepFor(game, seconds) {
  let t = 0
  while (t < seconds && game.phase === 'playing') {
    step(game, 1 / 60)
    t += 1 / 60
  }
  return t
}

test('holding climbs and releasing dives', () => {
  const game = createGame(1, 0)
  press(game)
  const startY = game.y
  stepFor(game, 0.25)
  assert.ok(game.y < startY, 'held player should climb')

  release(game)
  const dippedY = game.y
  stepFor(game, 0.25)
  assert.ok(game.y > dippedY, 'released player should dive')
  assert.equal(game.phase, 'playing')
})

test('hitting the ceiling crashes the run', () => {
  const game = createGame(1, 0)
  press(game)
  stepFor(game, 3)
  assert.equal(game.phase, 'dead')
})

test('hitting an obstacle crashes, missing it does not', () => {
  const crashed = createGame(1, 0)
  press(crashed)
  crashed.obstacles = [
    { x: crashed.distance + PLAYER_X + 40, w: 30, y0: 0, y1: VIEW_H },
  ]
  crashed.nextSpawnX = Number.MAX_SAFE_INTEGER
  stepFor(crashed, 1)
  assert.equal(crashed.phase, 'dead')

  const cleared = createGame(1, 0)
  press(cleared)
  cleared.obstacles = [
    { x: cleared.distance + PLAYER_X + 40, w: 30, y0: VIEW_H - 60, y1: VIEW_H },
  ]
  cleared.nextSpawnX = Number.MAX_SAFE_INTEGER
  // Climb over the low floor block, stopping before the ceiling climb
  // would kill the wave on its own.
  stepFor(cleared, 0.3)
  assert.equal(cleared.phase, 'playing')
})

test('score grows with distance and speed ramps up over time', () => {
  const game = createGame(1, 0)
  press(game)
  const startSpeed = game.speed
  // Autopilot: steer toward the middle of the next passable gap.
  let t = 0
  while (game.phase === 'playing' && t < 8) {
    const px = game.distance + PLAYER_X
    const next = game.obstacles.find((o) => o.x + o.w > px)
    if (next) {
      let lo = 40
      let hi = VIEW_H - 40
      for (const o of game.obstacles) {
        if (o.x !== next.x) continue
        if (o.y0 === 0) lo = Math.max(lo, o.y1 + 24)
        if (o.y1 === VIEW_H) hi = Math.min(hi, o.y0 - 24)
      }
      if (lo < hi) {
        if (game.y > (lo + hi) / 2) press(game)
        else release(game)
      }
    }
    step(game, 1 / 60)
    t += 1 / 60
  }
  assert.ok(scoreOf(game) > 20, `expected some distance score, got ${scoreOf(game)}`)
  assert.ok(game.speed > startSpeed, 'speed should ramp up')
  assert.ok(game.obstacles.length >= 0)
  assert.ok(game.obstacles.some((o) => o.x > game.distance), 'obstacles generate ahead')
})

test('generation is deterministic for a seed and varies by seed', () => {
  const firstObstacles = (seed) => {
    const game = createGame(seed, 0)
    press(game)
    stepFor(game, 0.05)
    return JSON.stringify(game.obstacles)
  }
  assert.equal(firstObstacles(42), firstObstacles(42))
  assert.notEqual(firstObstacles(42), firstObstacles(43))
})

test('press after a crash restarts instantly and best score is kept', () => {
  const game = createGame(1, 0)
  press(game)
  stepFor(game, 3)
  assert.equal(game.phase, 'dead')
  const best = game.best
  assert.ok(best > 0)

  press(game)
  assert.equal(game.phase, 'playing')
  assert.equal(game.distance, 0)
  assert.equal(game.best, best)
  assert.equal(game.holding, true)
})

test('generated obstacles stay inside the world bounds', () => {
  const game = createGame(7, 0)
  press(game)
  let t = 0
  while (game.phase === 'playing' && t < 6) {
    // Bang-bang around the centre to stay alive long enough to generate.
    if (game.y > VIEW_H / 2) press(game)
    else release(game)
    step(game, 1 / 60)
    t += 1 / 60
  }
  assert.ok(game.obstacles.length > 0)
  for (const obs of game.obstacles) {
    assert.ok(obs.y0 >= 0 && obs.y1 <= VIEW_H, `obstacle ${obs.y0}-${obs.y1} out of bounds`)
    assert.ok(obs.w >= 24)
  }
  assert.ok(VIEW_W > 0 && VIEW_H > 0)
})

test('endless generation produces varied obstacle patterns', () => {
  const game = createGame(7, 0)
  press(game)
  const kinds = new Set()
  for (let i = 0; i < 900 && game.distance < 2600; i += 1) {
    // Keep the run alive artificially so generation keeps advancing.
    game.phase = 'playing'
    game.y = VIEW_H / 2
    game.vy = 0
    step(game, 1 / 60)
    for (const obs of game.obstacles) kinds.add(obs.kind || 'block')
  }
  assert.ok(game.distance >= 2600)
  for (const expected of ['block', 'pillar', 'spikes', 'stairs', 'platform']) {
    assert.ok(kinds.has(expected), `expected ${expected} obstacles, saw ${[...kinds]}`)
  }
})

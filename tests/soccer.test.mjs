import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FIELD_H,
  FIELD_W,
  KICK_MAX_SPEED,
  PLAYER_MAX_SPEED,
  VIEW_H,
  VIEW_W,
  WIN_SCORE,
  cameraTargetFor,
  clampCamera,
  computeKick,
  createGame,
  pointerDown,
  pointerMove,
  pointerUp,
  step,
} from '../src/soccer/engine.js'

function stepFor(game, seconds) {
  let t = 0
  while (t < seconds) {
    step(game, 1 / 60)
    t += 1 / 60
  }
}

test('computeKick follows the drag direction and scales with drag length', () => {
  const small = computeKick({ dragX: 10, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.equal(small.angle, 0)
  const big = computeKick({ dragX: 30, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.ok(big.power01 > small.power01)
  assert.ok(big.speed > small.speed)
})

test('computeKick follows a fast flick over the drag vector', () => {
  const kick = computeKick({ dragX: 20, dragY: 0, pointerVx: 0, pointerVy: -200, playerVx: 40, playerVy: 0 })
  assert.ok(Math.abs(kick.angle - -Math.PI / 2) < 1e-9)
  assert.ok(kick.power01 > 0.5)
})

test('computeKick falls back to player velocity, and to null with no input', () => {
  const kick = computeKick({ dragX: 0, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: -30, playerVy: 0 })
  assert.ok(Math.abs(kick.angle - Math.PI) < 1e-9)
  assert.equal(
    computeKick({ dragX: 0, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 }),
    null,
  )
})

test('holding and dragging steers the player toward the pointer', () => {
  const game = createGame()
  game.opponent.x = FIELD_W - 10
  game.opponent.y = 6
  const startX = game.player.x
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 60; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 18, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.ok(game.player.x > startX + 15)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) <= PLAYER_MAX_SPEED + 0.01)
})

test('releasing without the ball just stops the player', () => {
  const game = createGame()
  game.opponent.x = FIELD_W - 10
  game.opponent.y = 6
  pointerDown(game, game.player.x + 20, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    step(game, 1 / 60)
  }
  assert.ok(game.player.vx > 10)
  pointerUp(game, now)
  assert.equal(game.holding, false)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) < 5)
})

test('running into the ball picks it up and carries it ahead', () => {
  const game = createGame()
  game.opponent.x = FIELD_W - 10
  game.opponent.y = 6
  game.ball.x = game.player.x + 4
  game.ball.y = game.player.y
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 16, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, 'player')
  assert.ok(game.ball.x > game.player.x, 'ball rides ahead of the player')
  assert.ok(Math.abs(game.ball.y - game.player.y) < 2)
})

test('releasing with the ball kicks it in the flick direction', () => {
  const game = createGame()
  game.opponent.x = FIELD_W - 10
  game.opponent.y = 6
  game.ball.x = game.player.x + 4
  game.ball.y = game.player.y
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 16, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, 'player')
  pointerMove(game, game.player.x + 14, game.player.y - 10, now)
  pointerMove(game, game.player.x + 22, game.player.y - 18, now + 0.05)
  const kick = pointerUp(game, now + 0.05)
  assert.ok(kick)
  assert.equal(game.ball.carriedBy, null)
  assert.ok(game.ball.vx > 0, 'shot goes right')
  assert.ok(game.ball.vy < 0, 'shot goes up-right with the flick')
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) > 40)
})

test('free ball slows with friction and bounces off the top wall', () => {
  const game = createGame()
  game.opponent.x = FIELD_W - 10
  game.opponent.y = 60
  game.ball.x = FIELD_W / 2
  game.ball.y = 10
  game.ball.vx = 0
  game.ball.vy = -50
  stepFor(game, 0.4)
  assert.ok(game.ball.vy > 0, 'ball bounced back down')
  const speedAfter = Math.hypot(game.ball.vx, game.ball.vy)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) < speedAfter)
})

test('scoring in the right goal pauses, resets kickoff, and resumes', () => {
  const game = createGame()
  game.ball.x = FIELD_W - 3
  game.ball.y = FIELD_H / 2
  game.ball.vx = KICK_MAX_SPEED
  game.ball.vy = 0
  stepFor(game, 0.3)
  assert.deepEqual(game.scores, [1, 0])
  assert.equal(game.phase, 'goal')
  let guard = 0
  while (game.phase === 'goal' && guard < 300) {
    step(game, 1 / 60)
    guard += 1
  }
  assert.equal(game.phase, 'playing')
  assert.equal(game.ball.x, FIELD_W / 2)
  assert.equal(game.ball.carriedBy, null)
})

test('first to five wins the match', () => {
  const game = createGame()
  game.scores[0] = WIN_SCORE - 1
  game.ball.x = FIELD_W - 3
  game.ball.y = FIELD_H / 2
  game.ball.vx = KICK_MAX_SPEED
  game.ball.vy = 0
  stepFor(game, 0.3)
  stepFor(game, 2)
  assert.equal(game.phase, 'over')
  assert.equal(game.winner, 'player')
})

test('AI carries the ball and kicks it toward the player goal', () => {
  const game = createGame()
  game.player.x = 10
  game.player.y = 6
  game.opponent.x = FIELD_W * 0.75
  game.opponent.y = FIELD_H / 2
  game.opponent.facing = { x: -1, y: 0 }
  game.ball.x = FIELD_W * 0.75 - 3.5
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = 'opponent'
  game.aiCarryTime = 0
  game.aiKickAfter = 0.4
  let vxWhenKicked = null
  for (let i = 0; i < 240 && vxWhenKicked === null; i += 1) {
    step(game, 1 / 60)
    if (game.ball.carriedBy === null && Math.hypot(game.ball.vx, game.ball.vy) > 10) {
      vxWhenKicked = game.ball.vx
    }
  }
  assert.ok(vxWhenKicked !== null && vxWhenKicked < 0, 'AI shot travels left at the player goal')
})

test('world is several viewports across and speeds are human-paced', () => {
  assert.ok(FIELD_W >= VIEW_W * 3)
  assert.ok(FIELD_H >= VIEW_H * 3)
  assert.ok(KICK_MAX_SPEED <= PLAYER_MAX_SPEED * 2.2)
})

test('camera target follows the player and clamps at world edges', () => {
  const game = createGame()
  game.player.x = 5
  game.player.y = 5
  game.ball.carriedBy = 'player'
  let target = cameraTargetFor(game)
  assert.equal(target.x, VIEW_W / 2)
  assert.equal(target.y, VIEW_H / 2)

  game.player.x = FIELD_W - 5
  game.player.y = FIELD_H - 5
  target = cameraTargetFor(game)
  assert.equal(target.x, FIELD_W - VIEW_W / 2)
  assert.equal(target.y, FIELD_H - VIEW_H / 2)

  // A world smaller than the viewport centres instead of scrolling.
  assert.equal(clampCamera(0, 50, 100), 25)
})

test('camera blends toward a free ball', () => {
  const game = createGame()
  game.player.x = 100
  game.player.y = FIELD_H / 2
  game.ball.x = 200
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = null
  const target = cameraTargetFor(game)
  assert.ok(Math.abs(target.x - (100 * 0.7 + 200 * 0.3)) < 1e-9)
})

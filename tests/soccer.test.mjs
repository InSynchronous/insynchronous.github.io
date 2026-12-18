import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AI_MAX_SPEED,
  BALL_MAX_SPEED,
  FIELD_H,
  FIELD_W,
  KICK_MAX_SPEED,
  PLAYER_MAX_SPEED,
  VIEW_H,
  VIEW_W,
  WIN_SCORE,
  allCharacters,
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
  while (t < seconds && game.phase === 'playing') {
    step(game, 1 / 60)
    t += 1 / 60
  }
  return t
}

test('computeKick follows the drag direction and scales with drag length', () => {
  const small = computeKick({ dragX: 70, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.equal(small.angle, 0)
  const big = computeKick({ dragX: 214, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.ok(big.power01 > small.power01)
  assert.ok(big.speed > small.speed)
  assert.ok(big.speed <= KICK_MAX_SPEED)
})

test('computeKick follows a fast flick over the drag vector', () => {
  const kick = computeKick({ dragX: 140, dragY: 0, pointerVx: 0, pointerVy: -1400, playerVx: 280, playerVy: 0 })
  assert.ok(Math.abs(kick.angle - -Math.PI / 2) < 1e-9)
  assert.ok(kick.power01 > 0.5)
})

test('computeKick falls back to player velocity, and to null with no input', () => {
  const kick = computeKick({ dragX: 0, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: -214, playerVy: 0 })
  assert.ok(Math.abs(kick.angle - Math.PI) < 1e-9)
  assert.equal(
    computeKick({ dragX: 0, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 }),
    null,
  )
})

test('holding and dragging steers the player toward the pointer at capped speed', () => {
  const game = createGame()
  const startX = game.player.x
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 60; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 128, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.ok(game.player.x > startX + 100)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) <= PLAYER_MAX_SPEED + 0.01)
})

test('releasing without the ball just stops the player', () => {
  const game = createGame()
  pointerDown(game, game.player.x + 140, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    step(game, 1 / 60)
  }
  assert.ok(game.player.vx > 70)
  pointerUp(game, now)
  assert.equal(game.holding, false)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) < 35)
})

test('running into the ball picks it up and carries it ahead', () => {
  const game = createGame()
  game.ball.x = game.player.x + 28
  game.ball.y = game.player.y
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 114, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, game.player)
  assert.ok(game.ball.x > game.player.x, 'ball rides ahead of the player')
  assert.ok(Math.abs(game.ball.y - game.player.y) < 14)
})

test('releasing with the ball kicks it in the flick direction', () => {
  const game = createGame()
  game.ball.x = game.player.x + 28
  game.ball.y = game.player.y
  pointerDown(game, game.player.x, game.player.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, game.player.x + 114, game.player.y, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, game.player)
  pointerMove(game, game.player.x + 100, game.player.y - 71, now)
  pointerMove(game, game.player.x + 157, game.player.y - 128, now + 0.05)
  const kick = pointerUp(game, now + 0.05)
  assert.ok(kick)
  assert.equal(game.ball.carriedBy, null)
  assert.ok(game.ball.vx > 0, 'shot goes right')
  assert.ok(game.ball.vy < 0, 'shot goes up-right with the flick')
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) > 200)
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) <= BALL_MAX_SPEED + 1)
})

test('free ball slows with friction and bounces off the top wall', () => {
  const game = createGame()
  game.ball.x = FIELD_W / 2
  game.ball.y = 70
  game.ball.vx = 0
  game.ball.vy = -350
  game.player.x = 200
  game.player.y = FIELD_H - 200
  stepFor(game, 0.4)
  assert.ok(game.ball.vy > 0, 'ball bounced back down')
  const speedAfter = Math.hypot(game.ball.vx, game.ball.vy)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) < speedAfter)
})

test('ball speed is hard-capped even from an impossible velocity', () => {
  const game = createGame()
  game.ball.x = FIELD_W / 2
  game.ball.y = FIELD_H / 2
  game.ball.vx = 9999
  game.ball.vy = 9999
  step(game, 1 / 60)
  assert.ok(Math.hypot(game.ball.vx, game.ball.vy) <= BALL_MAX_SPEED + 1)
})

test('scoring in the right goal pauses, resets kickoff, and resumes', () => {
  const game = createGame()
  game.ball.x = FIELD_W - 21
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
  game.ball.x = FIELD_W - 21
  game.ball.y = FIELD_H / 2
  game.ball.vx = KICK_MAX_SPEED
  game.ball.vy = 0
  stepFor(game, 0.3)
  let guard = 0
  while (game.phase === 'goal' && guard < 300) {
    step(game, 1 / 60)
    guard += 1
  }
  assert.equal(game.phase, 'over')
  assert.equal(game.winner, 0)
})

test('teams are 3v3 with distinct kickoff positions', () => {
  const game = createGame()
  assert.equal(game.allies.length, 2)
  assert.equal(game.opponents.length, 3)
  assert.equal(allCharacters(game).length, 6)
  assert.ok(game.allies.every((a) => a.team === 0))
  assert.ok(game.opponents.every((a) => a.team === 1))
  const spots = new Set(allCharacters(game).map((c) => `${c.x},${c.y}`))
  assert.equal(spots.size, 6)
})

test('AI speeds never exceed their caps while chasing', () => {
  const game = createGame()
  pointerDown(game, game.player.x + 140, game.player.y, 0)
  for (let i = 0; i < 180; i += 1) {
    step(game, 1 / 60)
    for (const ai of [...game.allies, ...game.opponents]) {
      assert.ok(
        Math.hypot(ai.vx, ai.vy) <= ai.maxSpeed + 0.01,
        `${ai.role} exceeded its cap`,
      )
      assert.ok(ai.maxSpeed <= AI_MAX_SPEED && AI_MAX_SPEED < PLAYER_MAX_SPEED)
    }
  }
})

test('a loose ball moving toward a teammate gets collected by them', () => {
  const game = createGame()
  game.player.x = 200
  game.player.y = 200
  const ally = game.allies[0]
  ally.x = 1000
  ally.y = FIELD_H / 2
  game.ball.x = 1050
  game.ball.y = FIELD_H / 2
  game.ball.vx = 200
  game.ball.vy = 0
  let collected = false
  for (let i = 0; i < 240 && !collected; i += 1) {
    step(game, 1 / 60)
    collected = game.ball.carriedBy === ally
  }
  assert.ok(collected, 'ally should intercept the loose ball')
})

test('an opponent intercepts a shot-bound ball before the goal', () => {
  const game = createGame()
  const goalie = game.opponents[0]
  goalie.x = FIELD_W - 150
  goalie.y = FIELD_H / 2
  game.player.x = 200
  game.player.y = 200
  game.ball.x = FIELD_W - 300
  game.ball.y = FIELD_H / 2
  game.ball.vx = KICK_MAX_SPEED
  game.ball.vy = 0
  let collected = false
  for (let i = 0; i < 240 && !collected; i += 1) {
    step(game, 1 / 60)
    collected = game.ball.carriedBy === goalie
  }
  assert.ok(collected, 'goalie should collect the incoming ball')
  assert.equal(game.phase, 'playing')
})

test('AI does not shoot instantly on pickup, then kicks toward the attack goal', () => {
  const game = createGame()
  const carrier = game.opponents[1]
  game.player.x = 70
  game.player.y = 70
  carrier.x = FIELD_W * 0.75
  carrier.y = FIELD_H / 2
  carrier.facing = { x: -1, y: 0 }
  carrier.carryTime = 0
  carrier.kickAfter = 1.0
  game.ball.x = carrier.x - 25
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = carrier

  stepFor(game, 0.5)
  assert.equal(game.ball.carriedBy, carrier, 'still dribbling after half a second')

  let kickVx = null
  for (let i = 0; i < 360 && kickVx === null; i += 1) {
    step(game, 1 / 60)
    if (
      game.ball.carriedBy === null &&
      Math.hypot(game.ball.vx, game.ball.vy) > 50
    ) {
      kickVx = game.ball.vx
    }
  }
  assert.ok(kickVx !== null && kickVx < 0, 'AI eventually kicks left, toward the player goal or a teammate ahead')
})

test('world is several viewports across and speeds are human-paced', () => {
  assert.ok(FIELD_W >= 2400)
  assert.ok(FIELD_H >= 1500)
  assert.ok(FIELD_W >= VIEW_W * 3)
  assert.ok(FIELD_H >= VIEW_H * 3)
  assert.ok(KICK_MAX_SPEED <= PLAYER_MAX_SPEED * 2.2)
  assert.ok(AI_MAX_SPEED < PLAYER_MAX_SPEED)
})

test('camera target follows the player and clamps at world edges', () => {
  const game = createGame()
  game.player.x = 35
  game.player.y = 35
  game.ball.carriedBy = game.player
  let target = cameraTargetFor(game)
  assert.equal(target.x, VIEW_W / 2)
  assert.equal(target.y, VIEW_H / 2)

  game.player.x = FIELD_W - 35
  game.player.y = FIELD_H - 35
  target = cameraTargetFor(game)
  assert.equal(target.x, FIELD_W - VIEW_W / 2)
  assert.equal(target.y, FIELD_H - VIEW_H / 2)

  assert.equal(clampCamera(0, 50, 100), 25)
})

test('camera blends toward a free ball', () => {
  const game = createGame()
  game.player.x = 700
  game.player.y = FIELD_H / 2
  game.ball.x = 1400
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = null
  const target = cameraTargetFor(game)
  assert.ok(Math.abs(target.x - (700 * 0.6 + 1400 * 0.4)) < 1e-9)
})

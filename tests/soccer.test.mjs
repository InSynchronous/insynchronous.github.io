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

function parkOpponents(game, except = null) {
  for (const opponent of game.opponents) {
    if (opponent === except) continue
    opponent.x = FIELD_W - 60
    opponent.y = 80
    opponent.vx = 0
    opponent.vy = 0
  }
}

test('computeKick follows the drag direction and scales with drag length', () => {
  const small = computeKick({ dragX: 70, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.equal(small.angle, 0)
  const big = computeKick({ dragX: 300, dragY: 0, pointerVx: 0, pointerVy: 0, playerVx: 0, playerVy: 0 })
  assert.ok(big.power01 > small.power01)
  assert.ok(big.speed > small.speed)
  assert.ok(big.speed <= KICK_MAX_SPEED)
})

test('computeKick follows a fast flick over the drag vector', () => {
  const kick = computeKick({ dragX: 140, dragY: 0, pointerVx: 0, pointerVy: -1400, playerVx: 0, playerVy: 0 })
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

test('teams are 5v5 with role balance and distinct kickoff spots', () => {
  const game = createGame()
  assert.equal(game.humanTeam.length, 5)
  assert.equal(game.opponents.length, 5)
  assert.equal(allCharacters(game).length, 10)
  for (const team of [game.humanTeam, game.opponents]) {
    const roles = team.map((c) => c.role)
    assert.ok(roles.includes('goalie'), 'has a goalkeeper')
    assert.ok(roles.includes('forward'), 'has a forward')
    assert.ok(roles.filter((r) => r === 'defender').length >= 1)
  }
  assert.ok(game.humanTeam.every((c) => c.team === 0))
  assert.ok(game.opponents.every((c) => c.team === 1))
  const spots = new Set(allCharacters(game).map((c) => `${c.x},${c.y}`))
  assert.equal(spots.size, 10)
  assert.ok(game.controlled.team === 0)
  assert.equal(game.player, game.controlled)
})

test('dragging anywhere steers the controlled player in the drag direction', () => {
  const game = createGame()
  parkOpponents(game)
  const startX = game.player.x
  // Press far from the player (screen space), drag right.
  pointerDown(game, 40, 40, 0)
  let now = 0
  for (let i = 0; i < 45; i += 1) {
    now += 1 / 60
    pointerMove(game, 40 + 160, 40, now)
    step(game, 1 / 60)
  }
  assert.ok(game.player.x > startX + 60, 'player moved right from a drag started anywhere')
  assert.ok(Math.hypot(game.player.vx, game.player.vy) <= PLAYER_MAX_SPEED + 0.01)
})

test('a longer drag sprints faster than a short drag', () => {
  const sprint = createGame()
  parkOpponents(sprint)
  pointerDown(sprint, 0, 0, 0)
  pointerMove(sprint, 240, 0, 0.05)
  stepFor(sprint, 0.6)
  const sprintSpeed = Math.hypot(sprint.player.vx, sprint.player.vy)

  const walk = createGame()
  parkOpponents(walk)
  pointerDown(walk, 0, 0, 0)
  pointerMove(walk, 24, 0, 0.05)
  stepFor(walk, 0.6)
  const walkSpeed = Math.hypot(walk.player.vx, walk.player.vy)

  assert.ok(sprintSpeed > walkSpeed * 1.8)
  assert.ok(sprintSpeed <= PLAYER_MAX_SPEED + 0.01)
})

test('releasing without the ball just stops the controlled player', () => {
  const game = createGame()
  parkOpponents(game)
  pointerDown(game, 0, 0, 0)
  pointerMove(game, 200, 0, 0.05)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) > 70)
  pointerUp(game, 0.1)
  assert.equal(game.holding, false)
  stepFor(game, 0.5)
  assert.ok(Math.hypot(game.player.vx, game.player.vy) < 35)
})

test('running into the ball picks it up and carries it ahead', () => {
  const game = createGame()
  parkOpponents(game)
  const controlled = game.controlled
  game.ball.x = controlled.x + 28
  game.ball.y = controlled.y
  game.ball.vx = 0
  game.ball.vy = 0
  pointerDown(game, 0, 100, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, 160, 100, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, game.controlled)
  assert.ok(game.ball.x > game.controlled.x, 'ball rides ahead of the carrier')
  assert.ok(Math.abs(game.ball.y - game.controlled.y) < 14)
})

test('a pass transfers possession and control to the receiving teammate', () => {
  const game = createGame()
  parkOpponents(game)
  const receiver = game.humanTeam.find((c) => c.role === 'midfielder')
  const passer = game.controlled
  passer.x = 1500
  passer.y = FIELD_H / 2
  passer.facing = { x: 1, y: 0 }
  receiver.x = 1760
  receiver.y = FIELD_H / 2
  receiver.vx = 0
  receiver.vy = 0
  game.ball.x = passer.x + 28
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = passer

  // Flick right: press, drag right fast, release.
  pointerDown(game, 0, 300, 0)
  pointerMove(game, 60, 300, 0.05)
  pointerMove(game, 120, 300, 0.1)
  const kick = pointerUp(game, 0.1)
  assert.ok(kick && game.ball.vx > 0, 'pass launched right')

  let received = false
  for (let i = 0; i < 300 && !received; i += 1) {
    step(game, 1 / 60)
    received = game.ball.carriedBy === receiver
  }
  assert.ok(received, 'teammate should collect the pass')
  assert.equal(game.controlled, receiver, 'control switches to the receiver')
  assert.equal(game.player, receiver)
})

test('on release control switches to the teammate nearest the loose ball', () => {
  const game = createGame()
  parkOpponents(game)
  const passer = game.controlled
  passer.x = 1200
  passer.y = FIELD_H / 2
  passer.facing = { x: 1, y: 0 }
  // Another teammate loiters ahead-right, closer to where the ball will be.
  const ahead = game.humanTeam.find((c) => c !== passer && c.role === 'midfielder')
  ahead.x = 1500
  ahead.y = FIELD_H / 2
  game.ball.x = passer.x + 28
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = passer

  pointerDown(game, 0, 0, 0)
  pointerMove(game, 90, 0, 0.05)
  pointerUp(game, 0.05)
  // Let the ball travel until it is nearer the ahead teammate than the passer.
  let switched = false
  for (let i = 0; i < 240 && !switched; i += 1) {
    step(game, 1 / 60)
    switched = game.controlled === ahead
  }
  assert.ok(switched, 'control should follow the ball to the nearest teammate')
})

test('an opponent intercepting a loose ball takes possession and control switches to nearest defender', () => {
  const game = createGame()
  const goalie = game.opponents.find((c) => c.role === 'goalie')
  goalie.x = FIELD_W - 150
  goalie.y = FIELD_H / 2
  goalie.vx = 0
  goalie.vy = 0
  game.ball.x = FIELD_W - 320
  game.ball.y = FIELD_H / 2
  game.ball.vx = KICK_MAX_SPEED
  game.ball.vy = 0
  game.ball.carriedBy = null

  let intercepted = false
  for (let i = 0; i < 300 && !intercepted; i += 1) {
    step(game, 1 / 60)
    intercepted = game.ball.carriedBy === goalie
  }
  assert.ok(intercepted, 'opponent should collect the incoming ball')
  assert.equal(game.phase, 'playing', 'no goal should have been scored first')
  // Controlled player is the human-team player nearest the ball now.
  let nearest = null
  let best = Infinity
  for (const member of game.humanTeam) {
    const d = Math.hypot(game.ball.x - member.x, game.ball.y - member.y)
    if (d < best) {
      best = d
      nearest = member
    }
  }
  assert.equal(game.controlled, nearest)
})

test('AI speeds never exceed their caps while chasing', () => {
  const game = createGame()
  pointerDown(game, 0, 0, 0)
  pointerMove(game, 240, 0, 0.05)
  for (let i = 0; i < 240; i += 1) {
    step(game, 1 / 60)
    for (const ai of allCharacters(game)) {
      // Nobody may exceed the human sprint cap; opponents (never
      // human-controlled) are held to their own lower cap every frame.
      // A human-team player who just lost control may still carry the
      // velocity from their last controlled frame for one step.
      assert.ok(Math.hypot(ai.vx, ai.vy) <= PLAYER_MAX_SPEED + 0.01)
      if (ai.team === 1) {
        assert.ok(
          Math.hypot(ai.vx, ai.vy) <= ai.maxSpeed + 0.01,
          `${ai.role} exceeded its cap`,
        )
      }
      assert.ok(ai.maxSpeed < PLAYER_MAX_SPEED, 'AI cap below human cap')
    }
  }
  assert.ok(AI_MAX_SPEED < PLAYER_MAX_SPEED)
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

test('AI does not shoot instantly on pickup, then kicks toward the attack goal', () => {
  const game = createGame()
  const carrier = game.opponents.find((c) => c.role === 'midfielder')
  carrier.x = FIELD_W * 0.75
  carrier.y = FIELD_H / 2
  carrier.facing = { x: -1, y: 0 }
  carrier.vx = -50
  carrier.carryTime = 0
  carrier.kickAfter = 1.0
  game.ball.x = carrier.x - 25
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = carrier
  game.player.x = 70
  game.player.y = 70

  stepFor(game, 0.5)
  assert.equal(game.ball.carriedBy, carrier, 'still dribbling after half a second')

  let kickVx = null
  for (let i = 0; i < 480 && kickVx === null; i += 1) {
    step(game, 1 / 60)
    if (
      game.ball.carriedBy === null &&
      Math.hypot(game.ball.vx, game.ball.vy) > 50
    ) {
      kickVx = game.ball.vx
    }
  }
  assert.ok(kickVx !== null && kickVx < 0, 'AI eventually kicks left, toward goal or a teammate ahead')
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
  assert.equal(game.controlled.team, 0)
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

test('world is several viewports across and speeds are human-paced', () => {
  assert.ok(FIELD_W >= 2400)
  assert.ok(FIELD_H >= 1500)
  assert.ok(FIELD_W >= VIEW_W * 3)
  assert.ok(FIELD_H >= VIEW_H * 3)
  assert.ok(KICK_MAX_SPEED <= PLAYER_MAX_SPEED * 2.2)
  assert.ok(AI_MAX_SPEED < PLAYER_MAX_SPEED)
})

test('camera follows the possession player and clamps at world edges', () => {
  const game = createGame()
  const carrier = game.opponents.find((c) => c.role === 'goalie')
  carrier.x = FIELD_W - 35
  carrier.y = FIELD_H - 35
  game.ball.x = carrier.x - 25
  game.ball.y = carrier.y
  game.ball.carriedBy = carrier
  game.controlled.x = FIELD_W - 35
  game.controlled.y = FIELD_H - 35
  const target = cameraTargetFor(game)
  assert.ok(target.x <= FIELD_W - VIEW_W / 2 + 1e-9)
  assert.ok(target.y <= FIELD_H - VIEW_H / 2 + 1e-9)
  assert.ok(target.x > FIELD_W - VIEW_W - 60, 'camera centres near the carrier at the far corner')

  const game2 = createGame()
  game2.controlled.x = 35
  game2.controlled.y = 35
  game2.ball.carriedBy = game2.controlled
  game2.ball.x = 60
  game2.ball.y = 35
  const target2 = cameraTargetFor(game2)
  assert.equal(target2.x, VIEW_W / 2)
  assert.equal(target2.y, VIEW_H / 2)

  assert.equal(clampCamera(0, 50, 100), 25)
})

test('camera blends toward a free ball from the controlled player', () => {
  const game = createGame()
  game.controlled.x = 700
  game.controlled.y = FIELD_H / 2
  game.ball.x = 1400
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = null
  const target = cameraTargetFor(game)
  assert.ok(Math.abs(target.x - (700 * 0.65 + 1400 * 0.35)) < 1e-9)
})

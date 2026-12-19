import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AI_MAX_SPEED,
  BALL_MAX_SPEED,
  FIELD_H,
  FIELD_W,
  KICK_MAX_SPEED,
  PLAYER_MAX_SPEED,
  STAND_X,
  STAND_Y,
  VIEW_H,
  VIEW_W,
  WIN_SCORE,
  WORLD_H,
  WORLD_W,
  allCharacters,
  cameraTargetFor,
  cancelPointer,
  clampCamera,
  computeKick,
  createGame,
  desiredViewWidth,
  offScreenIndicators,
  pickReceiver,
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

function parkOthers(game, except = []) {
  for (const character of allCharacters(game)) {
    if (except.includes(character)) continue
    character.x = 120
    character.y = 120
    character.vx = 0
    character.vy = 0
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

test('teams are 7v7 with goalkeepers and distinct kickoff spots', () => {
  const game = createGame()
  assert.equal(game.humanTeam.length, 7)
  assert.equal(game.opponents.length, 7)
  assert.equal(allCharacters(game).length, 14)
  for (const team of [game.humanTeam, game.opponents]) {
    const roles = team.map((c) => c.role)
    assert.ok(roles.includes('goalie'), 'has a goalkeeper')
    assert.ok(roles.includes('forward'), 'has a forward')
    assert.ok(roles.filter((r) => r === 'defender').length >= 2)
    assert.ok(roles.filter((r) => r === 'midfielder').length >= 2)
    assert.ok(team.every((c) => c.maxSpeed < PLAYER_MAX_SPEED), 'AI caps below human')
  }
  const spots = new Set(allCharacters(game).map((c) => `${c.x},${c.y}`))
  assert.equal(spots.size, 14)
  assert.equal(game.controlled.team, 0)
  assert.equal(game.player, game.controlled)
})

test('dragging steers the controlled player toward the pointer', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const startX = game.controlled.x
  const startY = game.controlled.y
  pointerDown(game, startX, startY, 0)
  let now = 0
  for (let i = 0; i < 45; i += 1) {
    now += 1 / 60
    pointerMove(game, startX + 220, startY, now)
    step(game, 1 / 60)
  }
  assert.ok(game.controlled.x > startX + 60, 'player runs toward the pointer')
  assert.ok(Math.hypot(game.controlled.vx, game.controlled.vy) <= PLAYER_MAX_SPEED + 0.01)
})

test('dragging with the pointer outside the field still steers reliably', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const startX = game.controlled.x
  pointerDown(game, startX, game.controlled.y, 0)
  let now = 0
  for (let i = 0; i < 45; i += 1) {
    now += 1 / 60
    pointerMove(game, -500, game.controlled.y, now)
    step(game, 1 / 60)
  }
  assert.ok(game.controlled.x < startX - 60, 'player follows the pointer out of bounds left')
})

test('a longer drag sprints faster than a short drag', () => {
  const sprint = createGame()
  parkOthers(sprint, [sprint.controlled])
  pointerDown(sprint, sprint.controlled.x, sprint.controlled.y, 0)
  pointerMove(sprint, sprint.controlled.x + 320, sprint.controlled.y, 0.05)
  stepFor(sprint, 0.6)
  const sprintSpeed = Math.hypot(sprint.controlled.vx, sprint.controlled.vy)

  const walk = createGame()
  parkOthers(walk, [walk.controlled])
  pointerDown(walk, walk.controlled.x, walk.controlled.y, 0)
  pointerMove(walk, walk.controlled.x + 24, walk.controlled.y, 0.05)
  stepFor(walk, 0.6)
  const walkSpeed = Math.hypot(walk.controlled.vx, walk.controlled.vy)

  assert.ok(sprintSpeed > walkSpeed * 1.8)
  assert.ok(sprintSpeed <= PLAYER_MAX_SPEED + 0.01)
})

test('running into the ball picks it up and carries it ahead', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const controlled = game.controlled
  game.ball.x = controlled.x + 28
  game.ball.y = controlled.y
  game.ball.vx = 0
  game.ball.vy = 0
  pointerDown(game, controlled.x, controlled.y, 0)
  let now = 0
  for (let i = 0; i < 30; i += 1) {
    now += 1 / 60
    pointerMove(game, controlled.x + 160, controlled.y, now)
    step(game, 1 / 60)
  }
  assert.equal(game.ball.carriedBy, game.controlled)
  assert.ok(game.ball.x > game.controlled.x, 'ball rides ahead of the carrier')
})

test('pass selects the intended receiver, who runs to meet it, traps it, and takes control', () => {
  const game = createGame()
  parkOthers(game, [])
  const passer = game.controlled
  passer.x = 1000
  passer.y = FIELD_H / 2
  passer.vx = 0
  passer.vy = 0
  passer.facing = { x: 1, y: 0 }
  const receiver = game.humanTeam.find((c) => c.role === 'midfielder')
  receiver.x = 1500
  receiver.y = FIELD_H / 2 - 250
  receiver.vx = 0
  receiver.vy = 0
  game.ball.x = passer.x + 28
  game.ball.y = FIELD_H / 2
  game.ball.vx = 0
  game.ball.vy = 0
  game.ball.carriedBy = passer

  // Receiver nearest the flick direction, even though others are nearer the passer.
  assert.equal(pickReceiver(game, passer, 0), receiver)

  pointerDown(game, passer.x, passer.y, 0)
  pointerMove(game, passer.x + 60, passer.y, 0.05)
  pointerMove(game, passer.x + 120, passer.y, 0.1)
  const kick = pointerUp(game, 0.1)
  assert.ok(kick && game.ball.vx > 0, 'pass launched right')
  assert.equal(game.intendedReceiver, receiver)

  const receiverStartY = receiver.y
  let trapped = false
  let controlledDuringFlight = null
  for (let i = 0; i < 420 && !trapped; i += 1) {
    step(game, 1 / 60)
    if (i === 30) controlledDuringFlight = game.controlled
    trapped = game.ball.carriedBy === receiver
  }
  assert.equal(controlledDuringFlight, passer, 'control stays with passer while pass is in flight')
  assert.ok(receiver.y > receiverStartY + 80, 'receiver ran down to meet the pass')
  assert.ok(trapped, 'receiver traps the pass')
  assert.equal(game.controlled, receiver, 'human instantly takes control of the receiver')
  assert.equal(game.intendedReceiver, null)
})

test('a shot with no teammate near the flick line has no intended receiver', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const passer = game.controlled
  // Park everyone far below the upward flick line.
  for (const character of allCharacters(game)) {
    if (character !== passer) {
      character.x = passer.x
      character.y = FIELD_H - 60
    }
  }
  passer.x = 1000
  passer.y = FIELD_H / 2
  game.ball.x = passer.x + 28
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = passer
  // Flick straight up; parked teammates are all far below.
  pointerDown(game, passer.x, passer.y, 0)
  pointerMove(game, passer.x, passer.y - 120, 0.05)
  pointerUp(game, 0.05)
  assert.equal(game.intendedReceiver, null)
})

test('opponent intercepting a pass takes possession and control switches to nearest defender', () => {
  const game = createGame()
  const goalie = game.opponents.find((c) => c.role === 'goalie')
  goalie.x = FIELD_W - 150
  goalie.y = FIELD_H / 2
  goalie.vx = 0
  goalie.vy = 0
  for (const opponent of game.opponents) {
    if (opponent !== goalie) {
      opponent.x = 120
      opponent.y = 120
    }
  }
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
  assert.equal(game.phase, 'playing')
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
      assert.ok(Math.hypot(ai.vx, ai.vy) <= PLAYER_MAX_SPEED + 0.01)
      if (ai.team === 1) {
        assert.ok(
          Math.hypot(ai.vx, ai.vy) <= ai.maxSpeed + 0.01,
          `${ai.role} exceeded its cap`,
        )
      }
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
  game.controlled.x = 70
  game.controlled.y = 70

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
  assert.ok(WORLD_W > FIELD_W && WORLD_H > FIELD_H, 'stands extend beyond the pitch')
  assert.ok(FIELD_W >= VIEW_W * 2.5)
  assert.ok(FIELD_H >= VIEW_H * 2.5)
  assert.ok(KICK_MAX_SPEED <= PLAYER_MAX_SPEED * 2.2)
  assert.ok(AI_MAX_SPEED < PLAYER_MAX_SPEED)
})

test('camera leads ahead of the carrier so the attacking goal comes into view', () => {
  const game = createGame()
  const controlled = game.controlled
  controlled.x = 1900
  controlled.y = FIELD_H / 2
  controlled.vx = PLAYER_MAX_SPEED
  controlled.vy = 0
  controlled.facing = { x: 1, y: 0 }
  game.ball.x = controlled.x + 30
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = controlled
  const target = cameraTargetFor(game)
  assert.ok(target.x > controlled.x, 'camera leads ahead of the run')
  assert.ok(
    target.x + VIEW_W / 2 >= FIELD_W + 17 - 1,
    'full attacking goal (posts + net) is in view when carrying close',
  )
})

test('camera clamps at world edges and blends toward a loose ball', () => {
  const game = createGame()
  const controlled = game.controlled
  controlled.x = 35
  controlled.y = 35
  controlled.vx = -200
  controlled.vy = 0
  controlled.facing = { x: -1, y: 0 }
  game.ball.x = 60
  game.ball.y = 35
  game.ball.carriedBy = controlled
  let target = cameraTargetFor(game)
  assert.equal(target.x, VIEW_W / 2 - STAND_X)
  assert.equal(target.y, VIEW_H / 2 - STAND_Y)

  controlled.x = 700
  controlled.y = FIELD_H / 2
  controlled.vx = 0
  controlled.vy = 0
  game.ball.x = 1400
  game.ball.y = FIELD_H / 2
  game.ball.vx = 0
  game.ball.vy = 0
  game.ball.carriedBy = null
  target = cameraTargetFor(game)
  assert.ok(Math.abs(target.x - (700 * 0.55 + 1400 * 0.45)) < 1e-9)

  assert.equal(clampCamera(0, 50, 100), 25)
})

test('off-screen indicators flag the goal and a far loose ball', () => {
  const game = createGame()
  const camera = { x: VIEW_W / 2, y: VIEW_H / 2 }
  game.ball.x = FIELD_W / 2
  game.ball.y = FIELD_H / 2
  game.ball.carriedBy = null
  let indicators = offScreenIndicators(game, camera)
  assert.equal(indicators.attackGoal, true, 'right goal off-screen from the left edge')
  assert.equal(indicators.looseBall, true, 'centre ball is off-screen from the corner view')
  assert.equal(indicators.ballSideX, 1)

  game.ball.x = 200
  game.ball.y = 200
  indicators = offScreenIndicators(game, camera)
  assert.equal(indicators.looseBall, false, 'ball in view needs no indicator')

  game.ball.carriedBy = game.controlled
  game.ball.x = FIELD_W - 100
  indicators = offScreenIndicators(game, camera)
  assert.equal(indicators.looseBall, false, 'carried ball never flags loose')

  const rightCamera = { x: FIELD_W + STAND_X - VIEW_W / 2, y: FIELD_H / 2 }
  indicators = offScreenIndicators(game, rightCamera)
  assert.equal(indicators.attackGoal, false, 'goal visible from the right edge')
})

test('desired view width zooms out near a goal so player and goal both fit', () => {
  const game = createGame()
  const controlled = game.controlled
  // Midfield: base zoom.
  controlled.x = FIELD_W / 2
  controlled.y = FIELD_H / 2
  game.ball.carriedBy = controlled
  assert.equal(desiredViewWidth(game), VIEW_W)

  // Wing near the attacking goal: zoom out enough that the view,
  // clamped to the world including stands, covers both the player
  // (near the sideline) and the full goal mouth.
  controlled.x = 1900
  controlled.y = 100
  controlled.facing = { x: 1, y: 0 }
  game.ball.x = controlled.x + 30
  game.ball.y = 100
  const viewW = desiredViewWidth(game)
  assert.ok(viewW > VIEW_W * 1.5, `expected a wide zoom-out, got ${viewW}`)
  const viewH = (viewW * 668) / 1001
  const centerMinY = viewH / 2 - STAND_Y
  assert.ok(centerMinY - viewH / 2 <= controlled.y, 'player stays in view at the sideline')
  assert.ok(
    centerMinY + viewH / 2 >= FIELD_H / 2 + 143,
    'full goal mouth stays in view from the wing',
  )

  // The page's off-screen indicator respects the zoomed view.
  const zoomedCamera = { x: FIELD_W + STAND_X - viewW / 2, y: centerMinY, viewW }
  game.ball.carriedBy = controlled
  const indicators = offScreenIndicators(game, zoomedCamera)
  assert.equal(indicators.attackGoal, false)
})

test('a plain click without dragging does not launch the ball', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const controlled = game.controlled
  game.ball.x = controlled.x + 28
  game.ball.y = controlled.y
  game.ball.carriedBy = controlled
  pointerDown(game, controlled.x + 200, controlled.y, 0)
  const kick = pointerUp(game, 0.016)
  assert.equal(kick, null)
  assert.equal(game.ball.carriedBy, controlled, 'ball stays dribbled after a click')
})

test('a cancelled drag never kicks the ball', () => {
  const game = createGame()
  parkOthers(game, [game.controlled])
  const controlled = game.controlled
  game.ball.x = controlled.x + 28
  game.ball.y = controlled.y
  game.ball.carriedBy = controlled
  pointerDown(game, controlled.x, controlled.y, 0)
  pointerMove(game, controlled.x + 160, controlled.y, 0.05)
  cancelPointer(game)
  assert.equal(game.holding, false)
  assert.equal(game.ball.carriedBy, controlled, 'cancel must not launch the ball')
  assert.equal(pointerUp(game, 0.1), null)
})

test('ball bounces off a goal post instead of scoring through it', () => {
  const game = createGame()
  parkOthers(game, [])
  const goalTop = FIELD_H / 2 - 143
  game.ball.x = FIELD_W - 40
  game.ball.y = goalTop - 30
  game.ball.vx = 220
  game.ball.vy = 220
  game.ball.carriedBy = null
  let bounced = false
  for (let i = 0; i < 120 && !bounced; i += 1) {
    step(game, 1 / 60)
    if (game.ball.vx < 0) bounced = true
  }
  assert.ok(bounced, 'ball should reflect off the post')
  assert.deepEqual(game.scores, [0, 0])
})

test('opponents run to the predicted intercept point of a loose ball', () => {
  const game = createGame()
  parkOthers(game, [])
  const chaser = game.opponents.find((c) => c.role === 'midfielder')
  chaser.x = 1500
  chaser.y = FIELD_H / 2 - 300
  chaser.vx = 0
  chaser.vy = 0
  game.ball.x = 1100
  game.ball.y = FIELD_H / 2
  game.ball.vx = 300
  game.ball.vy = 150
  game.ball.carriedBy = null
  let collectedByOpponent = false
  for (let i = 0; i < 420 && !collectedByOpponent; i += 1) {
    step(game, 1 / 60)
    collectedByOpponent = game.ball.carriedBy?.team === 1
  }
  assert.ok(collectedByOpponent, 'an opponent should intercept the loose ball')
  assert.equal(game.phase, 'playing')
})

// Drag-and-shoot soccer engine: pure game logic for a top-down flick
// soccer game. One input only — hold and drag to steer your player, run
// into the ball to dribble it ahead of you, release to kick it.
// Player attacks the right-hand goal, the basic AI attacks the left.
// Coordinates are pitch units on a FIELD_W x FIELD_H pitch. The world is
// deliberately much larger than the screen (the page renders a scrolling
// camera viewport of roughly 100x67 units): goals sit at the far ends,
// crossing the pitch takes ~10 seconds at full sprint, and even a maximum
// kick (68 u/s, decaying at BALL_FRICTION) travels only about half the
// pitch before it can be intercepted.

export const FIELD_W = 336
export const FIELD_H = 218
export const GOAL_WIDTH = 40
export const PLAYER_R = 2.2
export const BALL_R = 1.35
export const OPPONENT_R = 2.2
export const WIN_SCORE = 5

export const PLAYER_MAX_SPEED = 34
export const AI_MAX_SPEED = 28
export const KICK_MIN_SPEED = 16
export const KICK_MAX_SPEED = 68

const BALL_FRICTION = 14 // units/s^2 rolling deceleration
const WALL_RESTITUTION = 0.72
const GOAL_PAUSE = 1.6 // seconds to celebrate before kickoff reset

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

// Camera viewport shown by the page (world units). The page canvas is
// 1001x668, so VIEW_H keeps the same aspect and world units stay square.
export const VIEW_W = 100
export const VIEW_H = (VIEW_W * 668) / 1001

export function clampCamera(center, worldSize, viewSize) {
  if (worldSize <= viewSize) return worldSize / 2
  return clamp(center, viewSize / 2, worldSize - viewSize / 2)
}

// Where the camera should centre: on the player, blended toward a free
// ball or centred between player and opponent while the opponent carries.
export function cameraTargetFor(state) {
  const ball = state.ball
  let fx = state.player.x
  let fy = state.player.y
  if (ball.carriedBy === 'opponent') {
    fx = (state.player.x + ball.x) / 2
    fy = (state.player.y + ball.y) / 2
  } else if (ball.carriedBy === null) {
    fx = state.player.x * 0.7 + ball.x * 0.3
    fy = state.player.y * 0.7 + ball.y * 0.3
  }
  return {
    x: clampCamera(fx, FIELD_W, VIEW_W),
    y: clampCamera(fy, FIELD_H, VIEW_H),
  }
}

function len(x, y) {
  return Math.sqrt(x * x + y * y)
}

// Pure kick calculation from the release state: the shot goes where the
// player was dragging/flicking, harder for a longer drag or faster flick.
// Returns {angle, power01, speed} or null when there is no direction.
export function computeKick({ dragX, dragY, pointerVx, pointerVy, playerVx, playerVy }) {
  const pointerSpeed = len(pointerVx || 0, pointerVy || 0)
  const dragLen = len(dragX || 0, dragY || 0)
  const playerSpeed = len(playerVx || 0, playerVy || 0)

  let dx
  let dy
  if (pointerSpeed > 18) {
    dx = pointerVx
    dy = pointerVy
  } else if (dragLen > 1.5) {
    dx = dragX
    dy = dragY
  } else if (playerSpeed > 4) {
    dx = playerVx
    dy = playerVy
  } else {
    return null
  }

  const power01 = clamp(
    Math.max(
      0.18,
      (dragLen / 30) * 0.6 +
        (pointerSpeed / 240) * 0.55 +
        (playerSpeed / PLAYER_MAX_SPEED) * 0.3,
    ),
    0,
    1,
  )
  return {
    angle: Math.atan2(dy, dx),
    power01,
    speed: KICK_MIN_SPEED + power01 * (KICK_MAX_SPEED - KICK_MIN_SPEED),
  }
}

function resetKickoff(state) {
  state.player.x = FIELD_W * 0.25
  state.player.y = FIELD_H / 2
  state.player.vx = 0
  state.player.vy = 0
  state.player.facing = { x: 1, y: 0 }
  state.opponent.x = FIELD_W * 0.75
  state.opponent.y = FIELD_H / 2
  state.opponent.vx = 0
  state.opponent.vy = 0
  state.opponent.facing = { x: -1, y: 0 }
  state.ball.x = FIELD_W / 2
  state.ball.y = FIELD_H / 2
  state.ball.vx = 0
  state.ball.vy = 0
  state.ball.carriedBy = null
  state.holding = false
  state.pointer = null
  state.pointerSamples = []
  state.aiCarryTime = 0
  state.aiKickAfter = 1.4 + Math.random() * 1.6
}

export function createGame() {
  const state = {
    player: { x: 0, y: 0, vx: 0, vy: 0, facing: { x: 1, y: 0 } },
    opponent: { x: 0, y: 0, vx: 0, vy: 0, facing: { x: -1, y: 0 } },
    ball: { x: 0, y: 0, vx: 0, vy: 0, carriedBy: null },
    scores: [0, 0], // [player, opponent]
    phase: 'playing', // playing | goal | over
    winner: null,
    goalTimer: 0,
    holding: false,
    pointer: null,
    pointerSamples: [],
    aiCarryTime: 0,
    aiKickAfter: 2,
  }
  resetKickoff(state)
  return state
}

export function pointerDown(state, x, y, now) {
  if (state.phase !== 'playing') return
  state.holding = true
  state.pointer = { x, y }
  state.pointerSamples = [{ x, y, t: now }]
}

export function pointerMove(state, x, y, now) {
  if (!state.holding) return
  state.pointer = { x, y }
  state.pointerSamples.push({ x, y, t: now })
  while (
    state.pointerSamples.length > 2 &&
    now - state.pointerSamples[0].t > 0.12
  ) {
    state.pointerSamples.shift()
  }
}

function pointerVelocity(state, now) {
  const samples = state.pointerSamples
  if (samples.length < 2) return { vx: 0, vy: 0 }
  const first = samples[0]
  const last = samples[samples.length - 1]
  const dt = last.t - first.t
  if (dt < 0.02) return { vx: 0, vy: 0 }
  void now
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt }
}

// Release: if the player is carrying the ball, kick it in the
// dragging/flicking direction; otherwise just stop.
export function pointerUp(state, now) {
  if (!state.holding) return null
  state.holding = false
  const pointer = state.pointer
  const samples = state.pointerSamples
  state.pointer = null
  state.pointerSamples = []

  if (state.ball.carriedBy !== 'player' || !pointer) return null
  const vel = pointerVelocity({ pointerSamples: samples }, now)
  const kick = computeKick({
    dragX: pointer.x - state.player.x,
    dragY: pointer.y - state.player.y,
    pointerVx: vel.vx,
    pointerVy: vel.vy,
    playerVx: state.player.vx,
    playerVy: state.player.vy,
  })
  if (!kick) return null
  state.ball.carriedBy = null
  state.ball.vx = Math.cos(kick.angle) * kick.speed
  state.ball.vy = Math.sin(kick.angle) * kick.speed
  // Nudge the ball clear of the player so it launches cleanly.
  state.ball.x += Math.cos(kick.angle) * 0.5
  state.ball.y += Math.sin(kick.angle) * 0.5
  return kick
}

function steer(character, targetX, targetY, maxSpeed, responsiveness, dt) {
  const dx = targetX - character.x
  const dy = targetY - character.y
  const dist = len(dx, dy)
  let desiredX = 0
  let desiredY = 0
  if (dist > 0.4) {
    const speed = Math.min(maxSpeed, dist * 6)
    desiredX = (dx / dist) * speed
    desiredY = (dy / dist) * speed
  }
  const blend = Math.min(1, dt * responsiveness)
  character.vx += (desiredX - character.vx) * blend
  character.vy += (desiredY - character.vy) * blend
  if (len(character.vx, character.vy) > 2) {
    const speed = len(character.vx, character.vy)
    character.facing = { x: character.vx / speed, y: character.vy / speed }
  } else if (dist > 1.5) {
    character.facing = { x: dx / dist, y: dy / dist }
  }
}

function moveCharacter(character, radius, dt) {
  character.x += character.vx * dt
  character.y += character.vy * dt
  character.x = clamp(character.x, radius, FIELD_W - radius)
  character.y = clamp(character.y, radius, FIELD_H - radius)
}

function carryBall(state, carrier, who, dt) {
  const ball = state.ball
  const speed = len(carrier.vx, carrier.vy)
  const ahead =
    (who === 'player' ? PLAYER_R : OPPONENT_R) + BALL_R + 0.7 + speed * 0.02
  const desiredX = carrier.x + carrier.facing.x * ahead
  const desiredY = carrier.y + carrier.facing.y * ahead
  const blend = Math.min(1, dt * 14)
  ball.x += (desiredX - ball.x) * blend
  ball.y += (desiredY - ball.y) * blend
  ball.vx = carrier.vx
  ball.vy = carrier.vy
}

function tryPickup(state, character, who) {
  const ball = state.ball
  const radius = who === 'player' ? PLAYER_R : OPPONENT_R
  const dist = len(ball.x - character.x, ball.y - character.y)
  if (dist < radius + BALL_R + 0.2) {
    if (ball.carriedBy !== who) {
      ball.carriedBy = who
      ball.vx = 0
      ball.vy = 0
      if (who === 'opponent') {
        state.aiCarryTime = 0
        state.aiKickAfter = 1.2 + Math.random() * 1.8
      }
    }
    return true
  }
  return false
}

function aiKick(state) {
  const ball = state.ball
  const goalX = 0
  const goalY = FIELD_H / 2
  const angle = Math.atan2(goalY - ball.y, goalX - ball.x) + (Math.random() - 0.5) * 0.3
  const speed = 40 + Math.random() * 14
  ball.carriedBy = null
  ball.vx = Math.cos(angle) * speed
  ball.vy = Math.sin(angle) * speed
}

function stepAI(state, dt) {
  const opponent = state.opponent
  const ball = state.ball
  if (ball.carriedBy === 'opponent') {
    steer(opponent, 0, FIELD_H / 2, AI_MAX_SPEED, 6, dt)
    state.aiCarryTime += dt
    const distToGoal = len(0 - ball.x, FIELD_H / 2 - ball.y)
    if (state.aiCarryTime > state.aiKickAfter || distToGoal < 110) {
      aiKick(state)
    }
  } else {
    // Chase the loose ball or the player's dribble.
    steer(opponent, ball.x, ball.y, AI_MAX_SPEED, 6, dt)
  }
}

function bounceBallOffWalls(state) {
  const ball = state.ball
  const goalTop = FIELD_H / 2 - GOAL_WIDTH / 2
  const goalBottom = FIELD_H / 2 + GOAL_WIDTH / 2
  const inMouth = ball.y > goalTop && ball.y < goalBottom

  if (ball.y < BALL_R) {
    ball.y = BALL_R
    ball.vy = Math.abs(ball.vy) * WALL_RESTITUTION
  } else if (ball.y > FIELD_H - BALL_R) {
    ball.y = FIELD_H - BALL_R
    ball.vy = -Math.abs(ball.vy) * WALL_RESTITUTION
  }
  if (ball.x < BALL_R) {
    if (inMouth) return 'opponent'
    ball.x = BALL_R
    ball.vx = Math.abs(ball.vx) * WALL_RESTITUTION
  } else if (ball.x > FIELD_W - BALL_R) {
    if (inMouth) return 'player'
    ball.x = FIELD_W - BALL_R
    ball.vx = -Math.abs(ball.vx) * WALL_RESTITUTION
  }
  return null
}

function separateCharacters(state) {
  const a = state.player
  const b = state.opponent
  const dx = b.x - a.x
  const dy = b.y - a.y
  const minDist = PLAYER_R + OPPONENT_R
  const dist = len(dx, dy)
  if (dist > 0 && dist < minDist) {
    const push = ((minDist - dist) / 2) * 0.8
    const nx = dx / dist
    const ny = dy / dist
    a.x -= nx * push
    a.y -= ny * push
    b.x += nx * push
    b.y += ny * push
  }
}

export function step(state, dt) {
  if (state.phase === 'over') return
  if (state.phase === 'goal') {
    state.goalTimer -= dt
    if (state.goalTimer <= 0) {
      if (state.scores[0] >= WIN_SCORE || state.scores[1] >= WIN_SCORE) {
        state.winner = state.scores[0] >= WIN_SCORE ? 'player' : 'opponent'
        state.phase = 'over'
      } else {
        resetKickoff(state)
        state.phase = 'playing'
      }
    }
    return
  }

  const player = state.player
  if (state.holding && state.pointer) {
    steer(player, state.pointer.x, state.pointer.y, PLAYER_MAX_SPEED, 10, dt)
  } else {
    const speed = len(player.vx, player.vy)
    if (speed > 0) {
      const slowed = Math.max(0, speed - 140 * dt)
      const scale = speed > 0 ? slowed / speed : 0
      player.vx *= scale
      player.vy *= scale
    }
  }
  stepAI(state, dt)

  moveCharacter(player, PLAYER_R, dt)
  moveCharacter(state.opponent, OPPONENT_R, dt)
  separateCharacters(state)

  const ball = state.ball
  if (ball.carriedBy === 'player') {
    carryBall(state, player, 'player', dt)
  } else if (ball.carriedBy === 'opponent') {
    carryBall(state, state.opponent, 'opponent', dt)
  } else {
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    const speed = len(ball.vx, ball.vy)
    if (speed > 0) {
      const slowed = Math.max(0, speed - BALL_FRICTION * dt)
      ball.vx *= slowed / speed
      ball.vy *= slowed / speed
    }
    const scored = bounceBallOffWalls(state)
    if (scored) {
      state.scores[scored === 'player' ? 0 : 1] += 1
      state.phase = 'goal'
      state.goalTimer = GOAL_PAUSE
      state.holding = false
      state.pointer = null
      return
    }
  }

  if (ball.carriedBy !== 'player') tryPickup(state, player, 'player')
  if (ball.carriedBy !== 'opponent') {
    tryPickup(state, state.opponent, 'opponent')
  }
  if (ball.carriedBy === 'player') carryBall(state, player, 'player', dt)
  if (ball.carriedBy === 'opponent') {
    carryBall(state, state.opponent, 'opponent', dt)
  }
}

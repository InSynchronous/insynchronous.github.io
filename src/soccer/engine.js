// Drag-and-shoot soccer engine: pure game logic for a top-down flick
// soccer match with a scrolling camera world. One human input — hold and
// drag to steer your player, run into the ball to dribble it ahead of
// you, release to kick it. Teams are 3v3: the human plus two AI
// teammates (teams attack right) against three AI opponents. All AI
// movement is speed-capped at or below the human max with gradual
// steering, throttled reaction updates, and a short delay before pickup
// kicks are taken, so nothing teleports or snaps.
export const FIELD_W = 2400
export const FIELD_H = 1556
export const GOAL_WIDTH = 286
export const PLAYER_R = 15.7
export const BALL_R = 9.6
export const OPPONENT_R = 15.7
export const WIN_SCORE = 5

// Speeds are world units/sec. The camera viewport (VIEW_W x VIEW_H) is
// roughly a third of the pitch each way, so at full sprint the player
// crosses a screen in ~3s and the whole pitch in ~10s.
export const PLAYER_MAX_SPEED = 243
export const AI_MAX_SPEED = 238
export const KICK_MIN_SPEED = 114
export const KICK_MAX_SPEED = 486
export const BALL_MAX_SPEED = 486

const BALL_FRICTION = 100 // units/s^2 rolling deceleration
const WALL_RESTITUTION = 0.72
const GOAL_PAUSE = 1.6 // seconds to celebrate before kickoff reset
const PICKUP_COOLDOWN = 0.35 // seconds a kicker cannot re-collect own kick
const AI_REACTION_SECONDS = 0.14 // steering targets refresh at most this often

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function len(x, y) {
  return Math.sqrt(x * x + y * y)
}

// Camera viewport shown by the page (world units). The page canvas is
// 1001x668, so VIEW_H keeps the same aspect and world units stay square.
export const VIEW_W = 714
export const VIEW_H = (VIEW_W * 668) / 1001

export function clampCamera(center, worldSize, viewSize) {
  if (worldSize <= viewSize) return worldSize / 2
  return clamp(center, viewSize / 2, worldSize - viewSize / 2)
}

// Where the camera should centre: blended between the human player and
// the action at the ball, clamped so the view never leaves the pitch.
export function cameraTargetFor(state) {
  const ball = state.ball
  let fx = state.player.x
  let fy = state.player.y
  if (ball.carriedBy && ball.carriedBy !== state.player) {
    fx = (state.player.x + ball.x) / 2
    fy = (state.player.y + ball.y) / 2
  } else if (!ball.carriedBy) {
    fx = state.player.x * 0.6 + ball.x * 0.4
    fy = state.player.y * 0.6 + ball.y * 0.4
  }
  return {
    x: clampCamera(fx, FIELD_W, VIEW_W),
    y: clampCamera(fy, FIELD_H, VIEW_H),
  }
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
  if (pointerSpeed > 130) {
    dx = pointerVx
    dy = pointerVy
  } else if (dragLen > 11) {
    dx = dragX
    dy = dragY
  } else if (playerSpeed > 28) {
    dx = playerVx
    dy = playerVy
  } else {
    return null
  }

  const power01 = clamp(
    Math.max(
      0.18,
      (dragLen / 214) * 0.6 +
        (pointerSpeed / 1714) * 0.55 +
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

function makeCharacter(team, role, x, y, facingX, maxSpeed, homeX, homeY) {
  return {
    team,
    role,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: { x: facingX, y: 0 },
    radius: PLAYER_R,
    maxSpeed,
    homeX,
    homeY,
    targetX: x,
    targetY: y,
    thinkTimer: Math.random() * AI_REACTION_SECONDS,
    carryTime: 0,
    kickAfter: 1 + Math.random(),
    pickupCooldown: 0,
  }
}

function resetKickoff(state) {
  const place = (character, x, y, facingX) => {
    character.x = x
    character.y = y
    character.vx = 0
    character.vy = 0
    character.facing = { x: facingX, y: 0 }
    character.targetX = x
    character.targetY = y
    character.carryTime = 0
    character.kickAfter = 0.8 + Math.random() * 1.4
    character.pickupCooldown = 0
    character.thinkTimer = Math.random() * AI_REACTION_SECONDS
  }
  place(state.player, FIELD_W * 0.3, FIELD_H / 2, 1)
  place(state.allies[0], FIELD_W * 0.4, FIELD_H * 0.35, 1) // chaser
  place(state.allies[1], FIELD_W * 0.1, FIELD_H / 2, 1) // goalie
  place(state.opponents[0], FIELD_W * 0.9, FIELD_H / 2, -1) // goalie
  place(state.opponents[1], FIELD_W * 0.58, FIELD_H / 2, -1) // chaser
  place(state.opponents[2], FIELD_W * 0.62, FIELD_H * 0.65, -1) // support
  state.ball.x = FIELD_W / 2
  state.ball.y = FIELD_H / 2
  state.ball.vx = 0
  state.ball.vy = 0
  state.ball.carriedBy = null
  state.holding = false
  state.pointer = null
  state.pointerSamples = []
}

export function createGame() {
  const player = makeCharacter(0, 'human', 0, 0, 1, PLAYER_MAX_SPEED, 0, 0)
  const allies = [
    makeCharacter(0, 'chaser', 0, 0, 1, AI_MAX_SPEED, FIELD_W * 0.4, FIELD_H * 0.35),
    makeCharacter(0, 'goalie', 0, 0, 1, AI_MAX_SPEED * 0.92, FIELD_W * 0.1, FIELD_H / 2),
  ]
  const opponents = [
    makeCharacter(1, 'goalie', 0, 0, -1, AI_MAX_SPEED * 0.92, FIELD_W * 0.9, FIELD_H / 2),
    makeCharacter(1, 'chaser', 0, 0, -1, AI_MAX_SPEED, FIELD_W * 0.58, FIELD_H / 2),
    makeCharacter(1, 'support', 0, 0, -1, AI_MAX_SPEED * 0.95, FIELD_W * 0.62, FIELD_H * 0.65),
  ]
  const state = {
    player,
    allies,
    opponents,
    ball: { x: 0, y: 0, vx: 0, vy: 0, carriedBy: null },
    scores: [0, 0], // [human team, opponent team]
    phase: 'playing', // playing | goal | over
    winner: null,
    goalTimer: 0,
    holding: false,
    pointer: null,
    pointerSamples: [],
  }
  resetKickoff(state)
  return state
}

export function allCharacters(state) {
  return [state.player, ...state.allies, ...state.opponents]
}

function teamMembers(state, team) {
  return team === 0
    ? [state.player, ...state.allies]
    : [...state.opponents]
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

function pointerVelocity(samples) {
  if (samples.length < 2) return { vx: 0, vy: 0 }
  const first = samples[0]
  const last = samples[samples.length - 1]
  const dt = last.t - first.t
  if (dt < 0.02) return { vx: 0, vy: 0 }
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
  void now

  if (state.ball.carriedBy !== state.player || !pointer) return null
  const vel = pointerVelocity(samples)
  const kick = computeKick({
    dragX: pointer.x - state.player.x,
    dragY: pointer.y - state.player.y,
    pointerVx: vel.vx,
    pointerVy: vel.vy,
    playerVx: state.player.vx,
    playerVy: state.player.vy,
  })
  if (!kick) return null
  launchBall(state, state.player, kick.angle, kick.speed)
  return kick
}

// Puts the carried ball into free flight and starts the kicker's
// short pickup cooldown so a kick can't be instantly re-collected.
function launchBall(state, kicker, angle, speed) {
  const ball = state.ball
  ball.carriedBy = null
  ball.vx = Math.cos(angle) * speed
  ball.vy = Math.sin(angle) * speed
  ball.x += Math.cos(angle) * 4
  ball.y += Math.sin(angle) * 4
  kicker.pickupCooldown = PICKUP_COOLDOWN
}

function steer(character, targetX, targetY, maxSpeed, responsiveness, dt) {
  const dx = targetX - character.x
  const dy = targetY - character.y
  const dist = len(dx, dy)
  let desiredX = 0
  let desiredY = 0
  if (dist > 2.8) {
    const speed = Math.min(maxSpeed, dist * 6)
    desiredX = (dx / dist) * speed
    desiredY = (dy / dist) * speed
  }
  const blend = Math.min(1, dt * responsiveness)
  character.vx += (desiredX - character.vx) * blend
  character.vy += (desiredY - character.vy) * blend
  const speedNow = len(character.vx, character.vy)
  if (speedNow > Math.max(maxSpeed, 1)) {
    character.vx *= maxSpeed / speedNow
    character.vy *= maxSpeed / speedNow
  }
  if (speedNow > 14) {
    character.facing = { x: character.vx / speedNow, y: character.vy / speedNow }
  } else if (dist > 10) {
    character.facing = { x: dx / dist, y: dy / dist }
  }
}

function moveCharacter(character, dt) {
  character.x += character.vx * dt
  character.y += character.vy * dt
  character.x = clamp(character.x, character.radius, FIELD_W - character.radius)
  character.y = clamp(character.y, character.radius, FIELD_H - character.radius)
}

function carryBall(state, carrier, dt) {
  const ball = state.ball
  const speed = len(carrier.vx, carrier.vy)
  const ahead = carrier.radius + BALL_R + 5 + speed * 0.02
  const desiredX = carrier.x + carrier.facing.x * ahead
  const desiredY = carrier.y + carrier.facing.y * ahead
  const blend = Math.min(1, dt * 14)
  ball.x += (desiredX - ball.x) * blend
  ball.y += (desiredY - ball.y) * blend
  ball.vx = carrier.vx
  ball.vy = carrier.vy
}

function tryPickups(state) {
  const ball = state.ball
  for (const character of allCharacters(state)) {
    if (ball.carriedBy === character) continue
    if (character.pickupCooldown > 0) continue
    const dist = len(ball.x - character.x, ball.y - character.y)
    if (dist < character.radius + BALL_R + 1.4) {
      ball.carriedBy = character
      ball.vx = 0
      ball.vy = 0
      if (character !== state.player) {
        character.carryTime = 0
        character.kickAfter = 0.8 + Math.random() * 1.4
      }
      return character
    }
  }
  return null
}

function nearestOnTeam(state, character) {
  const ball = state.ball
  let nearest = true
  let best = len(ball.x - character.x, ball.y - character.y)
  for (const member of teamMembers(state, character.team)) {
    if (member === character) continue
    const d = len(ball.x - member.x, ball.y - member.y)
    if (d < best) {
      best = d
      nearest = false
    }
  }
  return nearest
}

function computeAiTarget(state, ai) {
  const ball = state.ball
  const carrier = ball.carriedBy
  const dir = ai.team === 0 ? 1 : -1
  const attackX = ai.team === 0 ? FIELD_W : 0
  const ownGoalX = ai.team === 0 ? 0 : FIELD_W

  if (carrier === ai) {
    return { x: attackX, y: ai.homeY }
  }

  const ownGoalieSpot = {
    x: clamp(ownGoalX + (ai.team === 0 ? 150 : -150), 30, FIELD_W - 30),
    y: ai.homeY * 0.65 + ball.y * 0.35,
  }

  if (carrier && carrier.team !== ai.team) {
    // Defend: nearest presses the carrier, goalie guards, others drop in.
    if (nearestOnTeam(state, ai)) return { x: ball.x, y: ball.y }
    if (ai.role === 'goalie') return ownGoalieSpot
    return {
      x: (ball.x + ownGoalX) / 2,
      y: ai.homeY,
    }
  }

  if (carrier) {
    // A teammate has it: support the attack ahead of the ball.
    if (ai.role === 'goalie') return ownGoalieSpot
    return {
      x: clamp(ball.x + dir * 300, 60, FIELD_W - 60),
      y: ai.homeY,
    }
  }

  // Loose ball.
  const inDefensiveThird =
    ai.team === 0 ? ball.x < FIELD_W * 0.3 : ball.x > FIELD_W * 0.7
  if (ai.role === 'goalie' && !inDefensiveThird) return ownGoalieSpot
  if (ai.role === 'chaser' || nearestOnTeam(state, ai)) {
    return { x: ball.x, y: ball.y }
  }
  return {
    x: clamp(ball.x + dir * 280, 60, FIELD_W - 60),
    y: ai.homeY,
  }
}

function aiKickOrPass(state, ai) {
  const ball = state.ball
  const dir = ai.team === 0 ? 1 : -1
  const goalX = ai.team === 0 ? FIELD_W : 0
  const goalY = FIELD_H / 2
  const distToGoal = len(goalX - ball.x, goalY - ball.y)
  const teammates = teamMembers(state, ai.team).filter((m) => m !== ai)
  const ahead = teammates.filter((m) =>
    dir === 1 ? m.x > ai.x + 60 : m.x < ai.x - 60,
  )

  if (distToGoal < 720 || ahead.length === 0) {
    const angle =
      Math.atan2(goalY - ball.y, goalX - ball.x) + (Math.random() - 0.5) * 0.18
    launchBall(state, ai, angle, 330 + Math.random() * 70)
    return
  }

  ahead.sort((a, b) =>
    dir === 1 ? b.x - a.x : a.x - b.x,
  )
  const receiver = ahead[0]
  const leadX = receiver.x + receiver.vx * 0.35
  const leadY = receiver.y + receiver.vy * 0.35
  const dist = len(leadX - ball.x, leadY - ball.y)
  const speed = clamp(Math.sqrt(2 * BALL_FRICTION * dist) * 1.15, 180, 460)
  launchBall(state, ai, Math.atan2(leadY - ball.y, leadX - ball.x), speed)
}

function stepAIPlayer(state, ai, dt) {
  ai.thinkTimer -= dt
  if (ai.thinkTimer <= 0) {
    const target = computeAiTarget(state, ai)
    ai.targetX = target.x
    ai.targetY = target.y
    ai.thinkTimer = AI_REACTION_SECONDS + Math.random() * 0.08
  }
  steer(ai, ai.targetX, ai.targetY, ai.maxSpeed, 5, dt)

  if (state.ball.carriedBy === ai) {
    ai.carryTime += dt
    if (ai.carryTime >= ai.kickAfter) {
      aiKickOrPass(state, ai)
    }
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
    if (inMouth) return 1
    ball.x = BALL_R
    ball.vx = Math.abs(ball.vx) * WALL_RESTITUTION
  } else if (ball.x > FIELD_W - BALL_R) {
    if (inMouth) return 0
    ball.x = FIELD_W - BALL_R
    ball.vx = -Math.abs(ball.vx) * WALL_RESTITUTION
  }
  return null
}

function capBallSpeed(ball) {
  const speed = len(ball.vx, ball.vy)
  if (speed > BALL_MAX_SPEED) {
    ball.vx *= BALL_MAX_SPEED / speed
    ball.vy *= BALL_MAX_SPEED / speed
  }
}

function separateCharacters(state) {
  const all = allCharacters(state)
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      const a = all[i]
      const b = all[j]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const minDist = a.radius + b.radius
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
  }
}

export function step(state, dt) {
  if (state.phase === 'over') return
  if (state.phase === 'goal') {
    state.goalTimer -= dt
    if (state.goalTimer <= 0) {
      if (state.scores[0] >= WIN_SCORE || state.scores[1] >= WIN_SCORE) {
        state.winner = state.scores[0] >= WIN_SCORE ? 0 : 1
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
      const slowed = Math.max(0, speed - 1000 * dt)
      const scale = slowed / speed
      player.vx *= scale
      player.vy *= scale
    }
  }

  for (const ai of [...state.allies, ...state.opponents]) {
    if (ai.pickupCooldown > 0) ai.pickupCooldown -= dt
    stepAIPlayer(state, ai, dt)
  }
  if (player.pickupCooldown > 0) player.pickupCooldown -= dt

  moveCharacter(player, dt)
  for (const ai of [...state.allies, ...state.opponents]) moveCharacter(ai, dt)
  separateCharacters(state)

  const ball = state.ball
  if (ball.carriedBy) {
    carryBall(state, ball.carriedBy, dt)
  } else {
    ball.x += ball.vx * dt
    ball.y += ball.vy * dt
    const speed = len(ball.vx, ball.vy)
    if (speed > 0) {
      const slowed = Math.max(0, speed - BALL_FRICTION * dt)
      ball.vx *= slowed / speed
      ball.vy *= slowed / speed
    }
    capBallSpeed(ball)
    const scored = bounceBallOffWalls(state)
    if (scored !== null) {
      state.scores[scored] += 1
      state.phase = 'goal'
      state.goalTimer = GOAL_PAUSE
      state.holding = false
      state.pointer = null
      return
    }
  }

  tryPickups(state)
  if (ball.carriedBy) carryBall(state, ball.carriedBy, dt)
}

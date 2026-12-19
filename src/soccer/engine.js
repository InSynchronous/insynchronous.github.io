// Drag-and-shoot soccer engine: pure game logic for a top-down flick
// soccer match with a scrolling camera world. 7v7: your team (left,
// attacks right) has seven players including a goalkeeper; you control
// whichever of them has/nearest the ball. One input only — press and
// drag: the controlled player runs toward the pointer (farther pointer
// = faster, up to sprint), and releasing kicks/passes the carried ball
// in the flick direction with drag-scaled power. The pitch sits inside
// a larger world with crowd/stands beyond every boundary line; play
// (players, ball, goals) is clamped to the pitch itself.
// Control auto-switches to the nearest teammate when the ball is loose
// and to the carrier when a teammate picks it up; opponents who collect
// a loose ball become the carrier and control switches to your nearest
// defender. All AI movement is speed-capped at or below the human max
// with gradual steering, throttled reactions, and a beat before AI
// kicks after pickup. Ball speed is hard-capped.
export const FIELD_W = 2400
export const FIELD_H = 1556
export const GOAL_WIDTH = 286
// Crowd/stands margin beyond the pitch lines, part of the world the
// camera can show but never part of play.
export const STAND_X = 170
export const STAND_Y = 140
export const WORLD_W = FIELD_W + STAND_X * 2
export const WORLD_H = FIELD_H + STAND_Y * 2
export const POST_R = 9
export const PLAYER_R = 15.7
export const BALL_R = 9.6
export const OPPONENT_R = 15.7
export const WIN_SCORE = 5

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
export const VIEW_W = 840
export const VIEW_H = (VIEW_W * 668) / 1001

export function clampCamera(center, worldSize, viewSize) {
  if (worldSize <= viewSize) return worldSize / 2
  return clamp(center, viewSize / 2, worldSize - viewSize / 2)
}

// Camera target: lead ahead of the possession player in their run
// direction so the attacking goal comes into view in time to aim, and
// anticipate loose-ball travel. The page smooths toward this target
// each frame (no snapping except at kickoff).
export function cameraTargetFor(state) {
  const ball = state.ball
  const carrier = ball.carriedBy
  const controlled = state.controlled
  let fx
  let fy
  if (carrier === controlled) {
    // Dribbling: lead in facing + velocity direction.
    fx = carrier.x + carrier.facing.x * 170 + carrier.vx * 0.35
    fy = carrier.y + carrier.facing.y * 110 + carrier.vy * 0.35
  } else if (carrier && carrier.team === 0) {
    // Teammate carrier (e.g. an intended receiver): lead them too.
    fx = carrier.x + carrier.facing.x * 120 + carrier.vx * 0.3
    fy = carrier.y + carrier.facing.y * 80 + carrier.vy * 0.3
  } else if (carrier) {
    // Opponent has it: midpoint, weighted toward the carrier.
    fx = carrier.x * 0.6 + controlled.x * 0.4
    fy = carrier.y * 0.6 + controlled.y * 0.4
  } else {
    // Loose ball: blend controlled player and ball, leading along both
    // the ball's flight and the controlled player's run.
    fx =
      controlled.x * 0.55 +
      ball.x * 0.45 +
      ball.vx * 0.25 +
      controlled.vx * 0.15
    fy =
      controlled.y * 0.55 +
      ball.y * 0.45 +
      ball.vy * 0.25 +
      controlled.vy * 0.15
  }
  // Clamp in world coordinates (pitch + stands), then back to pitch
  // coordinates so the camera can pull back far enough at each end to
  // show the full goal and the crowd beyond the line.
  return {
    x: clampCamera(fx + STAND_X, WORLD_W, VIEW_W) - STAND_X,
    y: clampCamera(fy + STAND_Y, WORLD_H, VIEW_H) - STAND_Y,
  }
}

// What lies off-screen right now, for edge indicators on the page:
// the attacking (right) goal and a loose ball far from the view.
// Desired viewport width (world units): base VIEW_W normally, zooming
// out near either goal so the focused player and the full goal mouth
// fit on screen at once even when attacking from a wing near the
// sideline. The page smooths toward this width each frame.
export function desiredViewWidth(state) {
  const focus = state.ball.carriedBy || state.controlled
  const goalX = focus.x > FIELD_W / 2 ? FIELD_W : 0
  const distX = Math.abs(goalX - focus.x)
  if (distX > 750) return VIEW_W
  const requiredH = Math.abs(focus.y - FIELD_H / 2) + GOAL_WIDTH + 280
  return clamp(requiredH * (1001 / 668), VIEW_W, 1650)
}

export function offScreenIndicators(state, camera) {
  const viewW = camera.viewW || VIEW_W
  const viewH = (viewW * 668) / 1001
  const viewL = camera.x - viewW / 2
  const viewR = camera.x + viewW / 2
  const viewT = camera.y - viewH / 2
  const viewB = camera.y + viewH / 2
  const goalVisible =
    FIELD_W >= viewL &&
    FIELD_W <= viewR &&
    FIELD_H / 2 >= viewT &&
    FIELD_H / 2 <= viewB
  const ball = state.ball
  const ballOutside =
    ball.x < viewL || ball.x > viewR || ball.y < viewT || ball.y > viewB
  return {
    attackGoal: !goalVisible,
    looseBall: !ball.carriedBy && ballOutside,
    ballSideX: ball.x < viewL ? -1 : ball.x > viewR ? 1 : 0,
    ballSideY: ball.y < viewT ? -1 : ball.y > viewB ? 1 : 0,
  }
}

// Predicted intercept point for a receiver chasing a loose ball:
// iterate time-to-reach vs ball travel (with friction losses).
export function predictIntercept(state, character) {
  const ball = state.ball
  let tx = ball.x
  let ty = ball.y
  for (let i = 0; i < 3; i += 1) {
    const dist = len(tx - character.x, ty - character.y)
    const t = dist / Math.max(character.maxSpeed, 1)
    tx = clamp(ball.x + (ball.vx * t) / 1.25, character.radius, FIELD_W - character.radius)
    ty = clamp(ball.y + (ball.vy * t) / 1.25, character.radius, FIELD_H - character.radius)
  }
  return { x: tx, y: ty }
}

// Pick the intended receiver for a kick: the teammate whose position
// best matches the kick direction/trajectory (not just the nearest).
export function pickReceiver(state, kicker, angle) {
  const dirX = Math.cos(angle)
  const dirY = Math.sin(angle)
  let best = null
  let bestScore = Infinity
  for (const member of teamMembers(state, kicker.team)) {
    if (member === kicker) continue
    const dx = member.x - kicker.x
    const dy = member.y - kicker.y
    const dist = len(dx, dy)
    if (dist < 1e-6) continue
    const memberAngle = Math.atan2(dy, dx)
    let angleDiff = Math.abs(memberAngle - angle)
    while (angleDiff > Math.PI) angleDiff = Math.abs(angleDiff - 2 * Math.PI)
    const projection = dx * dirX + dy * dirY
    const perp = Math.abs(dx * dirY - dy * dirX)
    let score = angleDiff * 900 + perp * 1.2 + dist * 0.05
    if (projection < 0) score += 600
    if (score < bestScore) {
      bestScore = score
      best = { member, angleDiff }
    }
  }
  return best && best.angleDiff < 1.15 ? best.member : null
}

// Pure kick calculation from the release state, in screen-drag terms:
// direction from the flick velocity if there is one, else the drag
// vector, else the player's run direction; power from drag length,
// flick speed, and sprint speed. Returns null with no direction.
export function computeKick({ dragX, dragY, pointerVx, pointerVy, playerVx, playerVy }) {
  const pointerSpeed = len(pointerVx || 0, pointerVy || 0)
  const dragLen = len(dragX || 0, dragY || 0)
  const playerSpeed = len(playerVx || 0, playerVy || 0)

  let dx
  let dy
  if (pointerSpeed > 110) {
    dx = pointerVx
    dy = pointerVy
  } else if (dragLen > 12) {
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
      (dragLen / 140) * 0.55 +
        (pointerSpeed / 1500) * 0.5 +
        (playerSpeed / PLAYER_MAX_SPEED) * 0.25,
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

const ROLE_SPEED_FACTOR = {
  goalie: 0.92,
  defender: 0.95,
  midfielder: 0.98,
  forward: 1.0,
}

// Formation templates as (role, xFracFromOwnGoal, yFrac) per team: 7v7.
const FORMATION = [
  ['goalie', 0.05, 0.5],
  ['defender', 0.16, 0.3],
  ['defender', 0.16, 0.7],
  ['midfielder', 0.32, 0.28],
  ['midfielder', 0.32, 0.72],
  ['midfielder', 0.4, 0.5],
  ['forward', 0.46, 0.42],
]

function makeCharacter(team, role, homeX, homeY) {
  const dir = team === 0 ? 1 : -1
  return {
    team,
    role,
    x: homeX,
    y: homeY,
    vx: 0,
    vy: 0,
    facing: { x: dir, y: 0 },
    radius: PLAYER_R,
    maxSpeed: AI_MAX_SPEED * (ROLE_SPEED_FACTOR[role] ?? 0.95),
    homeX,
    homeY,
    targetX: homeX,
    targetY: homeY,
    thinkTimer: Math.random() * AI_REACTION_SECONDS,
    carryTime: 0,
    kickAfter: 1 + Math.random(),
    pickupCooldown: 0,
  }
}

function buildTeam(team) {
  return FORMATION.map(([role, xFrac, yFrac]) => {
    const x = team === 0 ? FIELD_W * xFrac : FIELD_W * (1 - xFrac)
    const y = FIELD_H * yFrac
    return makeCharacter(team, role, x, y)
  })
}

function nearestToBall(state, members) {
  let best = null
  let bestDist = Infinity
  for (const member of members) {
    const d = len(state.ball.x - member.x, state.ball.y - member.y)
    if (d < bestDist) {
      bestDist = d
      best = member
    }
  }
  return best
}

// Control follows possession: a teammate carrier becomes the controlled
// player; otherwise the human-team player nearest the ball is. While a
// pass to a human-team receiver is in flight, control stays put so the
// receiver can run onto it under AI, then transfers on the trap.
export function updateControl(state) {
  const carrier = state.ball.carriedBy
  if (carrier && carrier.team === 0) {
    state.controlled = carrier
  } else if (
    !carrier &&
    state.intendedReceiver &&
    state.intendedReceiver.team === 0
  ) {
    // Pass in flight to a teammate: hold current control until pickup.
  } else {
    const nearest = nearestToBall(state, state.humanTeam)
    const current = state.controlled
    if (nearest && current && nearest !== current) {
      const distNearest = len(state.ball.x - nearest.x, state.ball.y - nearest.y)
      const distCurrent = len(state.ball.x - current.x, state.ball.y - current.y)
      // Hysteresis: only switch when clearly closer, so control does
      // not flicker between two teammates chasing the same loose ball.
      if (distNearest < distCurrent - 12) state.controlled = nearest
    } else if (nearest) {
      state.controlled = nearest
    }
  }
  // state.player aliases the controlled character for convenience.
  state.player = state.controlled
  return state.controlled
}

function resetKickoff(state) {
  for (const character of [...state.humanTeam, ...state.opponents]) {
    character.x = character.homeX
    character.y = character.homeY
    character.vx = 0
    character.vy = 0
    character.facing = { x: character.team === 0 ? 1 : -1, y: 0 }
    character.targetX = character.homeX
    character.targetY = character.homeY
    character.carryTime = 0
    character.kickAfter = 0.8 + Math.random() * 1.4
    character.pickupCooldown = 0
    character.thinkTimer = Math.random() * AI_REACTION_SECONDS
  }
  state.ball.x = FIELD_W / 2
  state.ball.y = FIELD_H / 2
  state.ball.vx = 0
  state.ball.vy = 0
  state.ball.carriedBy = null
  state.intendedReceiver = null
  state.passTeam = null
  state.holding = false
  state.dragAnchor = null
  state.dragCurrent = null
  state.pointerSamples = []
  updateControl(state)
}

export function createGame() {
  const humanTeam = buildTeam(0)
  // The human's characters sprint at the human cap when controlled;
  // their AI cap only applies while the AI drives them.
  const state = {
    humanTeam,
    opponents: buildTeam(1),
    player: humanTeam[6],
    controlled: humanTeam[6],
    intendedReceiver: null,
    passTeam: null,
    ball: { x: 0, y: 0, vx: 0, vy: 0, carriedBy: null },
    scores: [0, 0], // [human team, opponent team]
    phase: 'playing', // playing | goal | over
    winner: null,
    goalTimer: 0,
    holding: false,
    dragAnchor: null,
    dragCurrent: null,
    pointerSamples: [],
  }
  resetKickoff(state)
  return state
}

export function allCharacters(state) {
  return [...state.humanTeam, ...state.opponents]
}

function teamMembers(state, team) {
  return team === 0 ? state.humanTeam : state.opponents
}

// World-space drag input: press anywhere and drag — the controlled
// player runs toward the pointer (farther = faster, up to sprint).
// The anchor is kept only to measure how far the pointer travelled, so
// a simple click cannot launch the ball wildly.
export function pointerDown(state, worldX, worldY, now) {
  if (state.phase !== 'playing') return
  state.holding = true
  state.dragAnchor = { x: worldX, y: worldY }
  state.dragCurrent = { x: worldX, y: worldY }
  state.pointerSamples = [{ x: worldX, y: worldY, t: now }]
}

export function pointerMove(state, worldX, worldY, now) {
  if (!state.holding) return
  state.dragCurrent = { x: worldX, y: worldY }
  state.pointerSamples.push({ x: worldX, y: worldY, t: now })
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

// Release: kick/pass in the flick direction if carrying, then control
// switches to the teammate nearest the (now loose) ball.
export function pointerUp(state, now) {
  if (!state.holding) return null
  state.holding = false
  const anchor = state.dragAnchor
  const current = state.dragCurrent
  const samples = state.pointerSamples
  state.dragAnchor = null
  state.dragCurrent = null
  state.pointerSamples = []
  void now

  let kick = null
  if (state.ball.carriedBy === state.controlled && anchor && current) {
    const vel = pointerVelocity(samples)
    const travelled = len(current.x - anchor.x, current.y - anchor.y)
    const flickSpeed = len(vel.vx, vel.vy)
    // A plain click (no drag travel, no flick) never launches the ball.
    if (travelled >= 14 || flickSpeed > 110) {
      kick = computeKick({
        // Direction from the controlled player toward the pointer.
        dragX: current.x - state.controlled.x,
        dragY: current.y - state.controlled.y,
        pointerVx: vel.vx,
        pointerVy: vel.vy,
        playerVx: state.controlled.vx,
        playerVy: state.controlled.vy,
      })
    }
    if (kick) {
      const kicker = state.controlled
      launchBall(state, kicker, kick.angle, kick.speed)
      const receiver = pickReceiver(state, kicker, kick.angle)
      if (receiver) {
        state.intendedReceiver = receiver
        state.passTeam = 0
      }
    }
  }
  updateControl(state)
  return kick
}

// Cancelled drag (pointercancel/blur): stop holding, never kick.
export function cancelPointer(state) {
  state.holding = false
  state.dragAnchor = null
  state.dragCurrent = null
  state.pointerSamples = []
}

function launchBall(state, kicker, angle, speed) {
  const ball = state.ball
  ball.carriedBy = null
  state.intendedReceiver = null
  state.passTeam = null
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
  if (speedNow > maxSpeed) {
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
      const wasReceiver = state.intendedReceiver === character
      ball.carriedBy = character
      if (wasReceiver) {
        // Clean trap: face along the ball's arrival direction (or the
        // ball itself) so it settles at their feet, ready to dribble.
        const speed = len(ball.vx, ball.vy)
        if (speed > 20) {
          character.facing = { x: ball.vx / speed, y: ball.vy / speed }
        } else {
          const dx = ball.x - character.x
          const dy = ball.y - character.y
          const d = len(dx, dy)
          if (d > 0.001) character.facing = { x: dx / d, y: dy / d }
        }
      }
      ball.vx = 0
      ball.vy = 0
      state.intendedReceiver = null
      state.passTeam = null
      if (character !== state.controlled) {
        character.carryTime = 0
        character.kickAfter = 0.8 + Math.random() * 1.4
      }
      updateControl(state)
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
  const ownGoalieSpot = {
    x: clamp(ownGoalX + (ai.team === 0 ? 150 : -150), 30, FIELD_W - 30),
    y: ai.homeY * 0.65 + ball.y * 0.35,
  }
  const clampX = (x) => clamp(x, 60, FIELD_W - 60)

  if (carrier === ai) {
    return { x: attackX, y: ai.homeY }
  }

  if (carrier && carrier.team !== ai.team) {
    if (nearestOnTeam(state, ai)) return { x: ball.x, y: ball.y }
    if (ai.role === 'goalie') return ownGoalieSpot
    if (ai.role === 'defender') {
      return {
        x: ownGoalX + (ball.x - ownGoalX) * 0.35,
        y: ai.homeY * 0.5 + ball.y * 0.5,
      }
    }
    return { x: (ball.x + ownGoalX) / 2, y: ai.homeY }
  }

  if (carrier) {
    // Teammate (possibly the human) has it: support the attack.
    if (ai.role === 'goalie') return ownGoalieSpot
    if (ai.role === 'defender') {
      return { x: clampX(ball.x - dir * 200), y: ai.homeY }
    }
    if (ai.role === 'forward') {
      return { x: clampX(ball.x + dir * 430), y: FIELD_H - ai.homeY }
    }
    return { x: clampX(ball.x + dir * 300), y: ai.homeY }
  }

  // Loose ball with a designated pass receiver on this team: only the
  // receiver chases the pass (handled in stepAIPlayer); everyone else
  // holds shape / makes support runs instead of clumping on the ball.
  if (
    state.intendedReceiver &&
    state.intendedReceiver.team === ai.team &&
    state.intendedReceiver !== ai
  ) {
    if (ai.role === 'goalie') return ownGoalieSpot
    if (ai.role === 'forward') {
      return { x: clampX(ball.x + dir * 340), y: FIELD_H - ai.homeY }
    }
    if (ai.role === 'defender') {
      return {
        x: ownGoalX + (ball.x - ownGoalX) * 0.4,
        y: ai.homeY,
      }
    }
    return { x: clampX(ball.x + dir * 300), y: ai.homeY }
  }

  const inDefensiveThird =
    ai.team === 0 ? ball.x < FIELD_W * 0.3 : ball.x > FIELD_W * 0.7
  const inOwnHalf = ai.team === 0 ? ball.x < FIELD_W * 0.55 : ball.x > FIELD_W * 0.45
  if (ai.role === 'goalie' && !inDefensiveThird) return ownGoalieSpot
  if (ai.role === 'defender' && !inOwnHalf && !nearestOnTeam(state, ai)) {
    return { x: ownGoalX + (ball.x - ownGoalX) * 0.4, y: ai.homeY }
  }
  // Loose ball: the two teammates with the best predicted-intercept
  // arrival times chase the intercept point; everyone else holds shape.
  // (For the human team the controlled player is auto-switched to the
  // nearest, so AI chasers here are the second runners / opponents.)
  const chasers = teamMembers(state, ai.team)
    .filter((m) => m.role !== 'goalie' || inDefensiveThird)
    .map((m) => {
      const point = predictIntercept(state, m)
      const eta = len(point.x - m.x, point.y - m.y) / Math.max(m.maxSpeed, 1)
      return { m, eta, point }
    })
    .sort((a, b) => a.eta - b.eta)
    .slice(0, 2)
  const asChaser = chasers.find((c) => c.m === ai)
  if (asChaser) return asChaser.point
  if (ai.role === 'forward') {
    return { x: clampX(ball.x + dir * 300), y: FIELD_H - ai.homeY }
  }
  return { x: clampX(ball.x + dir * 280), y: ai.homeY }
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

  ahead.sort((a, b) => (dir === 1 ? b.x - a.x : a.x - b.x))
  const receiver = ahead[0]
  const leadX = receiver.x + receiver.vx * 0.35
  const leadY = receiver.y + receiver.vy * 0.35
  const dist = len(leadX - ball.x, leadY - ball.y)
  const speed = clamp(Math.sqrt(2 * BALL_FRICTION * dist) * 1.15, 180, 460)
  launchBall(state, ai, Math.atan2(leadY - ball.y, leadX - ball.x), speed)
  state.intendedReceiver = receiver
  state.passTeam = ai.team
}

function stepAIPlayer(state, ai, dt) {
  ai.thinkTimer -= dt
  if (ai.thinkTimer <= 0) {
    // The intended receiver of a pass actively runs to the predicted
    // intercept point; everyone else follows formation logic.
    const target =
      state.intendedReceiver === ai && !state.ball.carriedBy
        ? predictIntercept(state, ai)
        : computeAiTarget(state, ai)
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

  // Goal posts are solid circles at the mouth corners: reflect off them
  // instead of scoring through the woodwork.
  const posts = [
    { x: 0, y: goalTop },
    { x: 0, y: goalBottom },
    { x: FIELD_W, y: goalTop },
    { x: FIELD_W, y: goalBottom },
  ]
  for (const post of posts) {
    const dx = ball.x - post.x
    const dy = ball.y - post.y
    const dist = len(dx, dy)
    const minDist = BALL_R + POST_R
    if (dist > 0.001 && dist < minDist) {
      const nx = dx / dist
      const ny = dy / dist
      ball.x = post.x + nx * minDist
      ball.y = post.y + ny * minDist
      const dot = ball.vx * nx + ball.vy * ny
      if (dot < 0) {
        ball.vx -= (1 + WALL_RESTITUTION) * dot * nx
        ball.vy -= (1 + WALL_RESTITUTION) * dot * ny
      }
      return null
    }
  }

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

// Controlled-player steering: velocity toward the drag direction,
// scaled by drag length (short drag = walk, long drag = sprint).
function steerControlled(state, dt) {
  const character = state.controlled
  let desiredX = 0
  let desiredY = 0
  if (state.holding && state.dragCurrent) {
    // Run toward the pointer itself: direction from player to pointer,
    // speed scaled by distance (far pointer = sprint, arrival = stop).
    const dx = state.dragCurrent.x - character.x
    const dy = state.dragCurrent.y - character.y
    const dist = len(dx, dy)
    if (dist > 3) {
      const magnitude = PLAYER_MAX_SPEED * clamp(dist / 90, 0, 1)
      desiredX = (dx / dist) * magnitude
      desiredY = (dy / dist) * magnitude
    }
  }
  const responsiveness = state.holding ? 10 : 8
  const blend = Math.min(1, dt * responsiveness)
  character.vx += (desiredX - character.vx) * blend
  character.vy += (desiredY - character.vy) * blend
  const speedNow = len(character.vx, character.vy)
  if (speedNow > PLAYER_MAX_SPEED) {
    character.vx *= PLAYER_MAX_SPEED / speedNow
    character.vy *= PLAYER_MAX_SPEED / speedNow
  }
  if (speedNow > 14) {
    character.facing = { x: character.vx / speedNow, y: character.vy / speedNow }
  } else if (desiredX !== 0 || desiredY !== 0) {
    const m = len(desiredX, desiredY)
    character.facing = { x: desiredX / m, y: desiredY / m }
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

  steerControlled(state, dt)

  for (const character of allCharacters(state)) {
    if (character.pickupCooldown > 0) character.pickupCooldown -= dt
    if (character !== state.controlled) {
      stepAIPlayer(state, character, dt)
    }
  }

  for (const character of allCharacters(state)) moveCharacter(character, dt)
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
      state.dragAnchor = null
      state.dragCurrent = null
      return
    }
  }

  tryPickups(state)
  if (ball.carriedBy) carryBall(state, ball.carriedBy, dt)
  // Switching follows possession/loose-ball proximity continuously, so
  // after a pass the receiver becomes controlled as the ball reaches them.
  updateControl(state)
}

// Geometry Dash "wave" endless runner engine: pure logic.
// The player flies at a fixed screen x; the world scrolls past. Hold to
// climb diagonally up, release to dive diagonally down (classic 45° wave
// physics, smoothed slightly). Obstacles are generated procedurally ahead
// of the camera with passable gaps constrained to reachable heights.
// Coordinates are virtual pixels in a 960x540 viewport; y grows downward.

export const VIEW_W = 960
export const VIEW_H = 540
export const PLAYER_X = 230 // player screen x
export const PLAYER_R = 13

const BASE_SPEED = 300 // scroll units/sec at the start
const MAX_SPEED = 560
const SPEED_RAMP = 3.2 // extra units/sec gained per second survived
const VERTICAL_SMOOTHING = 18 // how fast vy turns toward up/down

function mulberry32(seed) {
  let a = seed >>> 0
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function resetRun(state) {
  state.phase = 'playing'
  state.distance = 0
  state.elapsed = 0
  state.speed = BASE_SPEED
  state.y = VIEW_H / 2
  state.vy = 0
  state.holding = false
  state.obstacles = []
  state.trail = []
  state.nextSpawnX = VIEW_W + 240
  state.lastPassCenter = VIEW_H / 2
}

export function createGame(seed = 1, best = 0) {
  const state = {
    phase: 'ready', // ready | playing | dead
    distance: 0,
    elapsed: 0,
    speed: BASE_SPEED,
    y: VIEW_H / 2,
    vy: 0,
    holding: false,
    obstacles: [],
    trail: [],
    nextSpawnX: VIEW_W + 240,
    lastPassCenter: VIEW_H / 2,
    best,
    rng: mulberry32(seed),
  }
  return state
}

export function scoreOf(state) {
  return Math.floor(state.distance / 25)
}

export function press(state) {
  if (state.phase === 'dead') {
    resetRun(state)
    state.holding = true
    return
  }
  if (state.phase === 'ready') {
    state.phase = 'playing'
  }
  state.holding = true
}

export function release(state) {
  state.holding = false
}

function generateAhead(state) {
  const ahead = state.distance + VIEW_W + 700
  while (state.nextSpawnX < ahead) {
    const difficulty = Math.min(1, state.elapsed / 90)
    const rand = state.rng
    const x = state.nextSpawnX
    const w = 30 + rand() * 14
    const spacing = 260 - difficulty * 50 + rand() * 110
    const roll = rand()
    let advanceW = w

    const clampPass = (center) => {
      const maxDelta = spacing * 0.75
      const clamped = Math.max(
        state.lastPassCenter - maxDelta,
        Math.min(state.lastPassCenter + maxDelta, center),
      )
      state.lastPassCenter = clamped
      return clamped
    }

    if (roll < 0.24) {
      // Block rising from the floor: pass over the top.
      const h = 110 + rand() * (160 + difficulty * 120)
      state.obstacles.push({ x, w, y0: VIEW_H - h, y1: VIEW_H, kind: 'block' })
      clampPass((VIEW_H - h) / 2 - 10)
    } else if (roll < 0.44) {
      // Block hanging from the ceiling: pass underneath.
      const h = 110 + rand() * (160 + difficulty * 120)
      state.obstacles.push({ x, w, y0: 0, y1: h, kind: 'block' })
      clampPass(h + (VIEW_H - h) / 2 + 10)
    } else if (roll < 0.62) {
      // Pillar pair with a gap window in the middle.
      const gapH = (178 - difficulty * 58) * (0.92 + rand() * 0.2)
      const wanted =
        state.lastPassCenter + (rand() * 2 - 1) * spacing * 0.55
      const gapCenter = clampPass(
        Math.max(gapH / 2 + 46, Math.min(VIEW_H - gapH / 2 - 46, wanted)),
      )
      state.obstacles.push({ x, w, y0: 0, y1: gapCenter - gapH / 2, kind: 'pillar' })
      state.obstacles.push({
        x,
        w,
        y0: gapCenter + gapH / 2,
        y1: VIEW_H,
        kind: 'pillar',
      })
    } else if (roll < 0.78) {
      // Spike row on the floor or ceiling (hitbox shorter than the
      // visual spikes, classic forgiving GD hitbox).
      const sw = 90 + rand() * 70
      const hitH = 36
      if (rand() < 0.5) {
        state.obstacles.push({ x, w: sw, y0: VIEW_H - hitH, y1: VIEW_H, kind: 'spikes' })
        clampPass((VIEW_H - hitH) / 2 - 10)
      } else {
        state.obstacles.push({ x, w: sw, y0: 0, y1: hitH, kind: 'spikes' })
        clampPass(hitH + (VIEW_H - hitH) / 2 + 10)
      }
      advanceW = sw
    } else if (roll < 0.9) {
      // Staircase ascending from the floor: pass over the top step.
      const steps = 3 + Math.floor(rand() * 2)
      const stepW = 36 + rand() * 8
      const baseH = 50 + rand() * 50
      const rise = 34 + rand() * 20
      for (let i = 0; i < steps; i += 1) {
        state.obstacles.push({
          x: x + i * stepW,
          w: stepW + 2,
          y0: VIEW_H - (baseH + i * rise),
          y1: VIEW_H,
          kind: 'stairs',
        })
      }
      clampPass((VIEW_H - (baseH + (steps - 1) * rise)) / 2 - 10)
      advanceW = steps * stepW
    } else {
      // Floating block: pass over or under it.
      const bw = 90 + rand() * 60
      const bh = 36 + rand() * 26
      const by = 90 + rand() * (VIEW_H - 180)
      state.obstacles.push({ x, w: bw, y0: by, y1: by + bh, kind: 'platform' })
      const over = by / 2
      const under = by + bh + (VIEW_H - (by + bh)) / 2
      clampPass(
        Math.abs(over - state.lastPassCenter) < Math.abs(under - state.lastPassCenter)
          ? over
          : under,
      )
      advanceW = bw
    }
    state.nextSpawnX += spacing + advanceW
  }
}

function circleHitsRect(cx, cy, r, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w))
  const closestY = Math.max(rect.y0, Math.min(cy, rect.y1))
  const dx = cx - closestX
  const dy = cy - closestY
  return dx * dx + dy * dy < r * r
}

export function step(state, dt) {
  if (state.phase === 'ready') {
    state.elapsed += dt
    state.y = VIEW_H / 2 + Math.sin(state.elapsed * 2.2) * 8
    return
  }
  if (state.phase !== 'playing') return

  state.elapsed += dt
  state.speed = Math.min(MAX_SPEED, BASE_SPEED + state.elapsed * SPEED_RAMP)
  state.distance += state.speed * dt

  const targetVy = (state.holding ? -1 : 1) * state.speed
  const blend = Math.min(1, dt * VERTICAL_SMOOTHING)
  state.vy += (targetVy - state.vy) * blend
  state.y += state.vy * dt

  const worldX = state.distance + PLAYER_X
  state.trail.push({ x: worldX, y: state.y })
  while (state.trail.length > 2 && state.trail[0].x < state.distance - 60) {
    state.trail.shift()
  }

  generateAhead(state)
  // Prune obstacles the player has passed.
  state.obstacles = state.obstacles.filter(
    (obs) => obs.x + obs.w > state.distance - 40,
  )

  let dead = state.y - PLAYER_R <= 0 || state.y + PLAYER_R >= VIEW_H
  if (!dead) {
    for (const obs of state.obstacles) {
      if (circleHitsRect(worldX, state.y, PLAYER_R, obs)) {
        dead = true
        break
      }
    }
  }

  if (dead) {
    state.phase = 'dead'
    const score = scoreOf(state)
    if (score > state.best) state.best = score
  }
}

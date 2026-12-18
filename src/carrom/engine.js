// Carrom engine: pure game logic for a simplified 2-player carrom game.
// Coordinates are board units on a 100x100 board; the playing surface runs
// from PLAY_MIN to PLAY_MAX with pockets centred on its four corners.
// Player 0 (white) shoots from the bottom baseline, player 1 (black) from
// the top. Physics is plain circle collision with cushion bounces and
// rolling friction, integrated in fixed substeps.

export const BOARD_SIZE = 100
export const PLAY_MIN = 8
export const PLAY_MAX = 92
export const COIN_R = 1.8
export const STRIKER_R = 2.4
export const POCKET_R = 3.6
export const POCKET_CAPTURE_DIST = 3.6
export const POCKETS = [
  { x: PLAY_MIN, y: PLAY_MIN },
  { x: PLAY_MAX, y: PLAY_MIN },
  { x: PLAY_MIN, y: PLAY_MAX },
  { x: PLAY_MAX, y: PLAY_MAX },
]
export const BASELINE_Y = [81, 19] // player 0 bottom, player 1 top
export const STRIKER_X_MIN = 27
export const STRIKER_X_MAX = 73

export const POINTS = { white: 10, black: 5, queen: 50 }
export const PLAYER_TYPES = ['white', 'black']

const CENTER = 50
const WALL_RESTITUTION = 0.82
const BALL_RESTITUTION = 0.94
const ROLL_DECEL = 36 // board units per second^2 of rolling friction
const STOP_SPEED = 2.5
const MIN_SHOT_SPEED = 34
const MAX_SHOT_SPEED = 190

function makePiece(id, type, x, y) {
  return {
    id,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    active: true,
    radius: type === 'striker' ? STRIKER_R : COIN_R,
    mass: type === 'striker' ? 2 : 1,
  }
}

export function createGame() {
  const pieces = []
  let id = 0
  pieces.push(makePiece(id++, 'queen', CENTER, CENTER))

  // Standard starting arrangement: queen in the middle, an inner ring of
  // six alternating coins and an outer ring of twelve, alternating colours.
  const ring = (radius, colours) => {
    colours.forEach((type, i) => {
      const angle = (i / colours.length) * Math.PI * 2 + Math.PI / 6
      pieces.push(
        makePiece(id++, type, CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius),
      )
    })
  }
  ring(COIN_R * 2 + 0.2, ['white', 'black', 'white', 'black', 'white', 'black'])
  ring((COIN_R * 2 + 0.2) * 2, [
    'black', 'white', 'black', 'white', 'black', 'white',
    'black', 'white', 'black', 'white', 'black', 'white',
  ])

  const striker = makePiece(id++, 'striker', CENTER, BASELINE_Y[0])
  pieces.push(striker)

  return {
    pieces,
    striker,
    turn: 0,
    phase: 'place', // place | moving | over
    scores: [0, 0],
    pocketedBy: [[], []],
    pendingQueen: null, // player index who must cover the queen next shot
    shot: null,
    winner: null,
  }
}

export function ownerOf(type) {
  if (type === 'white') return 0
  if (type === 'black') return 1
  return null
}

export function activeCoins(state, type) {
  return state.pieces.filter((p) => p.type === type && p.active)
}

// Extra grab tolerance beyond the striker's real radius so the puck is
// easy to hit with a finger, without making the whole board clickable.
export const STRIKER_HIT_TOLERANCE = 1.5

export function hitTestStriker(state, x, y) {
  const striker = state.striker
  const dx = x - striker.x
  const dy = y - striker.y
  const limit = striker.radius + STRIKER_HIT_TOLERANCE
  return dx * dx + dy * dy <= limit * limit
}

export function placeStriker(state, x) {
  if (state.phase !== 'place') return false
  const clamped = Math.max(STRIKER_X_MIN, Math.min(STRIKER_X_MAX, x))
  state.striker.x = clamped
  state.striker.y = BASELINE_Y[state.turn]
  state.striker.vx = 0
  state.striker.vy = 0
  state.striker.active = true
  return true
}

export function shoot(state, angle, power) {
  if (state.phase !== 'place' || !state.striker.active) return false
  const p = Math.max(0, Math.min(1, power))
  const speed = MIN_SHOT_SPEED + p * (MAX_SHOT_SPEED - MIN_SHOT_SPEED)
  for (const piece of state.pieces) {
    piece.vx = 0
    piece.vy = 0
  }
  state.striker.vx = Math.cos(angle) * speed
  state.striker.vy = Math.sin(angle) * speed
  state.shot = { player: state.turn, pocketed: [], strikerPocketed: false }
  state.phase = 'moving'
  return true
}

export function anyMoving(state) {
  return state.pieces.some(
    (p) => p.active && (p.vx !== 0 || p.vy !== 0),
  )
}

function pocketAt(piece) {
  for (const pocket of POCKETS) {
    const dx = piece.x - pocket.x
    const dy = piece.y - pocket.y
    if (dx * dx + dy * dy < POCKET_CAPTURE_DIST * POCKET_CAPTURE_DIST) {
      return pocket
    }
  }
  return null
}

function nearPocketMouth(piece) {
  const limit = POCKET_R + piece.radius + 0.8
  return POCKETS.some((pocket) => {
    const dx = piece.x - pocket.x
    const dy = piece.y - pocket.y
    return dx * dx + dy * dy < limit * limit
  })
}

function recordPocket(state, piece) {
  piece.active = false
  piece.vx = 0
  piece.vy = 0
  if (state.shot) {
    if (piece.type === 'striker') state.shot.strikerPocketed = true
    else state.shot.pocketed.push(piece)
  }
}

function bounceOffWalls(piece) {
  const min = PLAY_MIN + piece.radius
  const max = PLAY_MAX - piece.radius
  if (piece.x < min) {
    piece.x = min
    piece.vx = Math.abs(piece.vx) * WALL_RESTITUTION
  } else if (piece.x > max) {
    piece.x = max
    piece.vx = -Math.abs(piece.vx) * WALL_RESTITUTION
  }
  if (piece.y < min) {
    piece.y = min
    piece.vy = Math.abs(piece.vy) * WALL_RESTITUTION
  } else if (piece.y > max) {
    piece.y = max
    piece.vy = -Math.abs(piece.vy) * WALL_RESTITUTION
  }
}

function collide(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const minDist = a.radius + b.radius
  const distSq = dx * dx + dy * dy
  if (distSq >= minDist * minDist || distSq === 0) return
  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const overlap = minDist - dist
  const totalMass = a.mass + b.mass
  a.x -= nx * overlap * (b.mass / totalMass)
  a.y -= ny * overlap * (b.mass / totalMass)
  b.x += nx * overlap * (a.mass / totalMass)
  b.y += ny * overlap * (a.mass / totalMass)

  const rvx = a.vx - b.vx
  const rvy = a.vy - b.vy
  const velAlongNormal = rvx * nx + rvy * ny
  if (velAlongNormal <= 0) return
  const impulse = (-(1 + BALL_RESTITUTION) * velAlongNormal) / (1 / a.mass + 1 / b.mass)
  a.vx += (impulse / a.mass) * nx
  a.vy += (impulse / a.mass) * ny
  b.vx -= (impulse / b.mass) * nx
  b.vy -= (impulse / b.mass) * ny
}

export function step(state, dt) {
  if (state.phase !== 'moving') return
  const substeps = Math.max(1, Math.min(60, Math.ceil(dt / 0.002)))
  const h = dt / substeps

  for (let s = 0; s < substeps; s += 1) {
    for (const piece of state.pieces) {
      if (!piece.active || (piece.vx === 0 && piece.vy === 0)) continue
      piece.x += piece.vx * h
      piece.y += piece.vy * h
      const speed = Math.sqrt(piece.vx * piece.vx + piece.vy * piece.vy)
      const slowed = speed - ROLL_DECEL * h
      if (slowed <= STOP_SPEED) {
        piece.vx = 0
        piece.vy = 0
      } else {
        const scale = slowed / speed
        piece.vx *= scale
        piece.vy *= scale
      }
      if (pocketAt(piece)) {
        recordPocket(state, piece)
        continue
      }
      if (nearPocketMouth(piece)) {
        // Pockets are cut into the corners, so skip the cushion bounce in
        // the mouth area; a piece that crosses the cushion line there has
        // fallen into the pocket.
        const pastCushion =
          piece.x < PLAY_MIN - piece.radius * 0.5 ||
          piece.x > PLAY_MAX + piece.radius * 0.5 ||
          piece.y < PLAY_MIN - piece.radius * 0.5 ||
          piece.y > PLAY_MAX + piece.radius * 0.5
        if (pastCushion) recordPocket(state, piece)
        continue
      }
      bounceOffWalls(piece)
    }
    const active = state.pieces.filter((p) => p.active)
    for (let i = 0; i < active.length; i += 1) {
      for (let j = i + 1; j < active.length; j += 1) {
        collide(active[i], active[j])
      }
    }
  }
}

function placeAtCentre(state, piece) {
  const candidates = [{ x: CENTER, y: CENTER }]
  for (let ringIndex = 1; ringIndex <= 4; ringIndex += 1) {
    const radius = ringIndex * (COIN_R * 2 + 0.3)
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + ringIndex * 0.4
      candidates.push({
        x: CENTER + Math.cos(angle) * radius,
        y: CENTER + Math.sin(angle) * radius,
      })
    }
  }
  for (const spot of candidates) {
    const blocked = state.pieces.some(
      (p) =>
        p.active &&
        p !== piece &&
        Math.sqrt((p.x - spot.x) ** 2 + (p.y - spot.y) ** 2) <
          p.radius + piece.radius + 0.2,
    )
    if (!blocked) {
      piece.x = spot.x
      piece.y = spot.y
      break
    }
  }
  piece.vx = 0
  piece.vy = 0
  piece.active = true
}

function setupNextShot(state, player) {
  state.turn = player
  state.striker.active = true
  state.striker.x = CENTER
  state.striker.y = BASELINE_Y[player]
  state.striker.vx = 0
  state.striker.vy = 0
  state.shot = null
  state.phase = 'place'
}

// Applies scoring, queen-cover, foul and turn rules after the pieces stop.
// Returns a human-readable message describing what happened.
export function resolveShot(state) {
  if (state.phase !== 'moving' || !state.shot) return null
  const player = state.shot.player
  const pocketed = state.shot.pocketed
  const messages = []
  let continueTurn = false

  if (state.shot.strikerPocketed) {
    // Foul: coins pocketed on this shot go back to the centre, the pending
    // queen comes back too, and one previously pocketed coin of the
    // shooter's is returned as the penalty.
    for (const coin of pocketed) placeAtCentre(state, coin)
    if (state.pendingQueen === player) {
      const queen = state.pieces.find((p) => p.type === 'queen')
      placeAtCentre(state, queen)
      state.pendingQueen = null
    }
    const penalty = state.pocketedBy[player].pop()
    if (penalty) {
      state.scores[player] -= POINTS[penalty.type]
      placeAtCentre(state, penalty)
      messages.push(`Foul — striker pocketed. A ${penalty.type} coin comes back as penalty.`)
    } else {
      messages.push('Foul — striker pocketed. Turn passes over.')
    }
    setupNextShot(state, 1 - player)
    return messages.join(' ')
  }

  const own = pocketed.filter((c) => ownerOf(c.type) === player)
  const opponents = pocketed.filter(
    (c) => ownerOf(c.type) === 1 - player,
  )
  const queen = pocketed.find((c) => c.type === 'queen') || null

  for (const coin of [...own, ...opponents]) {
    state.scores[ownerOf(coin.type)] += POINTS[coin.type]
    state.pocketedBy[ownerOf(coin.type)].push(coin)
  }
  if (own.length > 0) {
    continueTurn = true
    messages.push(`${own.length} coin${own.length > 1 ? 's' : ''} pocketed — shoot again.`)
  }
  if (opponents.length > 0) {
    messages.push(
      `Pocketed ${opponents.length} opponent coin${opponents.length > 1 ? 's' : ''} for them.`,
    )
  }

  if (state.pendingQueen === player && !queen) {
    if (own.length > 0) {
      state.scores[player] += POINTS.queen
      state.pendingQueen = null
      continueTurn = true
      messages.push(`Queen covered (+${POINTS.queen}).`)
    } else {
      const queenPiece = state.pieces.find((p) => p.type === 'queen')
      placeAtCentre(state, queenPiece)
      state.pendingQueen = null
      messages.push('Queen not covered — she returns to the centre.')
    }
  }
  if (queen) {
    const noOwnLeft =
      activeCoins(state, PLAYER_TYPES[player]).length === 0
    if (own.length > 0 || noOwnLeft) {
      state.scores[player] += POINTS.queen
      messages.push(`Queen pocketed and covered (+${POINTS.queen}).`)
    } else {
      state.pendingQueen = player
      continueTurn = true
      messages.push('Queen pocketed — pocket one of your coins next shot to cover her.')
    }
  }
  // Win: first to clear their own coins (queen must be resolved first).
  for (const candidate of [player, 1 - player]) {
    if (
      activeCoins(state, PLAYER_TYPES[candidate]).length === 0 &&
      state.pendingQueen !== candidate
    ) {
      state.winner = candidate
      state.phase = 'over'
      state.shot = null
      messages.push(
        `${PLAYER_TYPES[candidate] === 'white' ? 'White' : 'Black'} clears the board and wins ${state.scores[0]}-${state.scores[1]}.`,
      )
      return messages.join(' ')
    }
  }

  setupNextShot(state, continueTurn ? player : 1 - player)
  if (messages.length === 0) messages.push('No coins pocketed.')
  return messages.join(' ')
}

// Serializable snapshot for peer-to-peer sync. The host sends one after
// every shot resolves; the guest applies it wholesale, so both clients
// converge even if floating-point simulation drifts between browsers.
export function snapshotGame(state) {
  return {
    turn: state.turn,
    phase: state.phase,
    scores: [...state.scores],
    pendingQueen: state.pendingQueen,
    winner: state.winner,
    pieces: state.pieces.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      active: p.active,
    })),
    pocketedBy: state.pocketedBy.map((list) => list.map((p) => p.id)),
  }
}

export function applySnapshot(state, snapshot) {
  const byId = new Map(state.pieces.map((p) => [p.id, p]))
  for (const pieceSnap of snapshot.pieces || []) {
    const piece = byId.get(pieceSnap.id)
    if (!piece) continue
    piece.x = pieceSnap.x
    piece.y = pieceSnap.y
    piece.active = pieceSnap.active
    piece.vx = 0
    piece.vy = 0
  }
  state.turn = snapshot.turn
  state.phase = snapshot.phase === 'moving' ? 'place' : snapshot.phase
  state.scores = [...(snapshot.scores || [0, 0])]
  state.pendingQueen = snapshot.pendingQueen ?? null
  state.winner = snapshot.winner ?? null
  state.pocketedBy = (snapshot.pocketedBy || [[], []]).map((ids) =>
    ids.map((id) => byId.get(id)).filter(Boolean),
  )
  state.shot = null
}

// Simple bot: pick one of its own coins (or the queen), choose the pocket
// and baseline placement that let the striker drive it straight in, and
// fire with a little angular noise so it is beatable.
export function chooseBotShot(state) {
  const player = state.turn
  const baselineY = BASELINE_Y[player]
  const targetType = PLAYER_TYPES[player]
  const targets = state.pieces.filter(
    (p) => p.active && (p.type === targetType || p.type === 'queen'),
  )
  if (targets.length === 0) return null

  let best = null
  for (const target of targets) {
    for (const pocket of POCKETS) {
      const dx = pocket.x - target.x
      const dy = pocket.y - target.y
      const coinToPocket = Math.sqrt(dx * dx + dy * dy)
      if (coinToPocket < 1e-6) continue
      const dirx = dx / coinToPocket
      const diry = dy / coinToPocket
      if (Math.abs(diry) < 0.15) continue
      const ghostX = target.x - dirx * (STRIKER_R + COIN_R)
      const ghostY = target.y - diry * (STRIKER_R + COIN_R)
      const t = (ghostY - baselineY) / diry
      if (t <= 0) continue
      const placementX = ghostX - dirx * t
      if (placementX < STRIKER_X_MIN || placementX > STRIKER_X_MAX) continue
      const cost = t + coinToPocket * 0.7 + (target.type === 'queen' ? -5 : 0)
      if (!best || cost < best.cost) {
        best = { placementX, dirx, diry, t, coinToPocket, cost }
      }
    }
  }

  if (!best) {
    const target = targets[0]
    const placementX = Math.max(
      STRIKER_X_MIN,
      Math.min(STRIKER_X_MAX, target.x),
    )
    return {
      placementX,
      angle:
        Math.atan2(target.y - baselineY, target.x - placementX) +
        (Math.random() - 0.5) * 0.05,
      power: 0.55,
    }
  }

  const power = Math.max(
    0.35,
    Math.min(0.92, 0.38 + (best.t + best.coinToPocket) / 220),
  )
  return {
    placementX: best.placementX,
    angle:
      Math.atan2(best.diry, best.dirx) + (Math.random() - 0.5) * 0.05,
    power,
  }
}

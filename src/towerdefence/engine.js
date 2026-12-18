// Tower defence engine: pure game logic for a grid-based TD.
// Enemies follow a fixed serpentine path from the left spawn to the base
// on the right. The player spends gold on towers placed on free grid
// cells (never on the path); towers fire homing projectiles at the
// enemy furthest along the path within range. Kills and wave clears
// pay gold; leaks cost lives. Surviving wave WIN_WAVE wins the match
// (endless mode can continue past it).

export const COLS = 16
export const ROWS = 10
export const CELL = 48
export const FIELD_W = COLS * CELL
export const FIELD_H = ROWS * CELL
export const START_GOLD = 180
export const START_LIVES = 20
export const WIN_WAVE = 20
export const SELL_REFUND_RATE = 0.7

export const TOWER_TYPES = {
  dart: {
    label: 'Dart',
    cost: 50,
    range: 112,
    damage: 12,
    interval: 0.5,
    projectileSpeed: 430,
    splash: 0,
    slowFactor: 0,
    slowDuration: 0,
    color: '#22d3ee',
  },
  cannon: {
    label: 'Cannon',
    cost: 110,
    range: 132,
    damage: 46,
    interval: 1.45,
    projectileSpeed: 310,
    splash: 56,
    slowFactor: 0,
    slowDuration: 0,
    color: '#fb923c',
  },
  frost: {
    label: 'Frost',
    cost: 80,
    range: 104,
    damage: 6,
    interval: 1.0,
    projectileSpeed: 390,
    splash: 0,
    slowFactor: 0.45,
    slowDuration: 1.3,
    color: '#93c5fd',
  },
  sniper: {
    label: 'Sniper',
    cost: 160,
    range: 216,
    damage: 95,
    interval: 2.4,
    projectileSpeed: 720,
    splash: 0,
    slowFactor: 0,
    slowDuration: 0,
    color: '#c084fc',
  },
}

const cellCenter = (col, row) => ({
  x: (col + 0.5) * CELL,
  y: (row + 0.5) * CELL,
})

// Serpentine path through grid cells, corner to corner.
const PATH_CELLS = [
  [0, 1], [12, 1], [12, 4], [3, 4], [3, 7], [15, 7],
]
export const PATH_WAYPOINTS = [
  { x: -CELL / 2, y: cellCenter(0, 1).y },
  cellCenter(12, 1),
  cellCenter(12, 4),
  cellCenter(3, 4),
  cellCenter(3, 7),
  { x: FIELD_W + CELL / 2, y: cellCenter(15, 7).y },
]

const pathCellSet = new Set()
for (let i = 0; i < PATH_CELLS.length - 1; i += 1) {
  let [col, row] = PATH_CELLS[i]
  const [endCol, endRow] = PATH_CELLS[i + 1]
  pathCellSet.add(`${col},${row}`)
  while (col !== endCol || row !== endRow) {
    if (col !== endCol) col += Math.sign(endCol - col)
    else row += Math.sign(endRow - row)
    pathCellSet.add(`${col},${row}`)
  }
}

export function isPathCell(col, row) {
  return pathCellSet.has(`${col},${row}`)
}

export function createGame() {
  return {
    phase: 'build', // build | wave | won | over
    gold: START_GOLD,
    lives: START_LIVES,
    wave: 0,
    kills: 0,
    endless: false,
    time: 0,
    towers: [],
    enemies: [],
    projectiles: [],
    spawnQueue: [],
    spawnTimer: 0,
    nextId: 1,
  }
}

export function towerAt(state, col, row) {
  return state.towers.find((t) => t.col === col && t.row === row) || null
}

export function placeTower(state, type, col, row) {
  const spec = TOWER_TYPES[type]
  if (!spec) return null
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null
  if (isPathCell(col, row)) return null
  if (towerAt(state, col, row)) return null
  if (state.gold < spec.cost) return null
  if (state.phase === 'over' || state.phase === 'won') return null

  state.gold -= spec.cost
  const center = cellCenter(col, row)
  const tower = {
    id: state.nextId++,
    type,
    col,
    row,
    x: center.x,
    y: center.y,
    cooldown: 0,
    angle: -Math.PI / 2,
    invested: spec.cost,
  }
  state.towers.push(tower)
  return tower
}

export function sellTowerAt(state, col, row) {
  const index = state.towers.findIndex((t) => t.col === col && t.row === row)
  if (index < 0) return 0
  const [tower] = state.towers.splice(index, 1)
  const refund = Math.floor(tower.invested * SELL_REFUND_RATE)
  state.gold += refund
  return refund
}

function enemyStats(kind, wave) {
  const scale = Math.pow(1.18, wave - 1)
  const base = {
    normal: { hp: 34 * scale, speed: 58 + wave * 1.6, reward: 6 + Math.floor(wave * 0.4), leak: 1, radius: 11 },
    runner: { hp: 20 * scale, speed: (58 + wave * 1.6) * 1.5, reward: 8 + Math.floor(wave * 0.4), leak: 1, radius: 9 },
    brute: { hp: 125 * scale, speed: (58 + wave * 1.6) * 0.62, reward: 16 + wave, leak: 2, radius: 16 },
    boss: { hp: 700 * scale, speed: 44 + wave, reward: 150, leak: 5, radius: 24 },
  }
  return base[kind]
}

export function waveComposition(wave, rand = Math.random) {
  const count = 7 + wave * 2
  const kinds = []
  const runnerChance = wave >= 2 ? Math.min(0.18 + wave * 0.01, 0.4) : 0
  const bruteChance = wave >= 4 ? Math.min(0.08 + (wave - 4) * 0.012, 0.22) : 0
  for (let i = 0; i < count; i += 1) {
    const roll = rand()
    if (roll < bruteChance) kinds.push('brute')
    else if (roll < bruteChance + runnerChance) kinds.push('runner')
    else kinds.push('normal')
  }
  if (wave % 10 === 0) kinds.push('boss')
  return kinds
}

export function startWave(state) {
  if (state.phase !== 'build') return false
  state.wave += 1
  state.spawnQueue = waveComposition(state.wave)
  state.spawnTimer = 0
  state.phase = 'wave'
  return true
}

export function continueEndless(state) {
  if (state.phase !== 'won') return false
  state.endless = true
  state.phase = 'build'
  return true
}

function spawnEnemy(state, kind) {
  const stats = enemyStats(kind, state.wave)
  const start = PATH_WAYPOINTS[0]
  state.enemies.push({
    id: state.nextId++,
    kind,
    x: start.x,
    y: start.y,
    hp: stats.hp,
    maxHp: stats.hp,
    speed: stats.speed,
    reward: stats.reward,
    leak: stats.leak,
    radius: stats.radius,
    waypointIndex: 1,
    distanceTraveled: 0,
    slowUntil: 0,
    slowFactor: 0,
    dead: false,
    leaked: false,
  })
}

function moveEnemies(state, dt) {
  for (const enemy of state.enemies) {
    if (enemy.dead || enemy.leaked) continue
    const slowed = state.time < enemy.slowUntil
    const speed = enemy.speed * (slowed ? enemy.slowFactor : 1)
    let remaining = speed * dt
    while (remaining > 0 && enemy.waypointIndex < PATH_WAYPOINTS.length) {
      const target = PATH_WAYPOINTS[enemy.waypointIndex]
      const dx = target.x - enemy.x
      const dy = target.y - enemy.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist <= remaining) {
        enemy.x = target.x
        enemy.y = target.y
        enemy.distanceTraveled += dist
        remaining -= dist
        enemy.waypointIndex += 1
      } else {
        enemy.x += (dx / dist) * remaining
        enemy.y += (dy / dist) * remaining
        enemy.distanceTraveled += remaining
        remaining = 0
      }
    }
    if (enemy.waypointIndex >= PATH_WAYPOINTS.length && !enemy.leaked) {
      enemy.leaked = true
      state.lives -= enemy.leak
    }
  }
}

function fireTowers(state, dt) {
  for (const tower of state.towers) {
    const spec = TOWER_TYPES[tower.type]
    tower.cooldown -= dt
    let target = null
    for (const enemy of state.enemies) {
      if (enemy.dead || enemy.leaked) continue
      const dx = enemy.x - tower.x
      const dy = enemy.y - tower.y
      if (dx * dx + dy * dy > spec.range * spec.range) continue
      if (!target || enemy.distanceTraveled > target.distanceTraveled) {
        target = enemy
      }
    }
    if (!target) continue
    tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x)
    if (tower.cooldown <= 0) {
      tower.cooldown = spec.interval
      state.projectiles.push({
        x: tower.x,
        y: tower.y,
        target,
        targetX: target.x,
        targetY: target.y,
        speed: spec.projectileSpeed,
        damage: spec.damage,
        splash: spec.splash,
        slowFactor: spec.slowFactor,
        slowDuration: spec.slowDuration,
        fromType: tower.type,
      })
    }
  }
}

function damageEnemy(state, enemy, amount, slowFactor, slowDuration) {
  if (enemy.dead || enemy.leaked) return
  enemy.hp -= amount
  if (slowFactor > 0) {
    const applies =
      slowDuration > 0 &&
      (state.time >= enemy.slowUntil || slowFactor < enemy.slowFactor)
    if (applies) {
      enemy.slowFactor = slowFactor
      enemy.slowUntil = state.time + slowDuration
    }
  }
  if (enemy.hp <= 0) {
    enemy.dead = true
    state.gold += enemy.reward
    state.kills += 1
  }
}

function moveProjectiles(state, dt) {
  const kept = []
  for (const projectile of state.projectiles) {
    const target = projectile.target
    if (target && !target.dead && !target.leaked) {
      projectile.targetX = target.x
      projectile.targetY = target.y
    }
    const dx = projectile.targetX - projectile.x
    const dy = projectile.targetY - projectile.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    const stepDist = projectile.speed * dt
    if (dist <= Math.max(stepDist, 6)) {
      // Impact.
      if (projectile.splash > 0) {
        for (const enemy of [...state.enemies]) {
          if (enemy.dead || enemy.leaked) continue
          const ex = enemy.x - projectile.targetX
          const ey = enemy.y - projectile.targetY
          if (ex * ex + ey * ey <= projectile.splash * projectile.splash) {
            damageEnemy(state, enemy, projectile.damage, 0, 0)
          }
        }
      } else if (target && !target.dead && !target.leaked) {
        damageEnemy(
          state,
          target,
          projectile.damage,
          projectile.slowFactor,
          projectile.slowDuration,
        )
      }
      continue
    }
    projectile.x += (dx / dist) * stepDist
    projectile.y += (dy / dist) * stepDist
    kept.push(projectile)
  }
  state.projectiles = kept
}

export function step(state, dt) {
  if (state.phase === 'over' || state.phase === 'won') return
  state.time += dt

  if (state.phase === 'wave') {
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= dt
      if (state.spawnTimer <= 0) {
        spawnEnemy(state, state.spawnQueue.shift())
        state.spawnTimer = Math.max(0.28, 0.55 - state.wave * 0.012)
      }
    }
    moveEnemies(state, dt)
    fireTowers(state, dt)
    moveProjectiles(state, dt)
    state.enemies = state.enemies.filter((e) => !e.dead && !e.leaked)

    if (state.lives <= 0) {
      state.lives = 0
      state.phase = 'over'
      return
    }
    if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
      state.gold += 20 + state.wave * 2
      if (state.wave >= WIN_WAVE && !state.endless) {
        state.phase = 'won'
      } else {
        state.phase = 'build'
      }
    }
  }
}

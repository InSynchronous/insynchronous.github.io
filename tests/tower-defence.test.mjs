import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  COLS,
  ROWS,
  START_GOLD,
  START_LIVES,
  TOWER_TYPES,
  WIN_WAVE,
  continueEndless,
  createGame,
  isPathCell,
  placeTower,
  sellTowerAt,
  startWave,
  step,
  towerAt,
  waveComposition,
} from '../src/towerdefence/engine.js'

function runWhileWave(game, maxSeconds = 180) {
  let t = 0
  while (game.phase === 'wave' && t < maxSeconds) {
    step(game, 1 / 60)
    t += 1 / 60
  }
  return t
}

test('placement rejects path, occupied, out-of-bounds, and unaffordable cells', () => {
  const game = createGame()
  assert.equal(isPathCell(5, 1), true)
  assert.equal(isPathCell(5, 2), false)
  assert.equal(placeTower(game, 'dart', 5, 1), null, 'path cell')
  assert.equal(placeTower(game, 'dart', -1, 0), null, 'out of bounds')
  assert.equal(placeTower(game, 'dart', COLS, 0), null, 'out of bounds')

  const placed = placeTower(game, 'dart', 5, 2)
  assert.ok(placed)
  assert.equal(game.gold, START_GOLD - TOWER_TYPES.dart.cost)
  assert.equal(placeTower(game, 'dart', 5, 2), null, 'occupied cell')

  game.gold = 10
  assert.equal(placeTower(game, 'sniper', 6, 2), null, 'insufficient gold')
})

test('selling refunds 70% and frees the cell', () => {
  const game = createGame()
  placeTower(game, 'cannon', 5, 2)
  const goldAfterBuy = game.gold
  const refund = sellTowerAt(game, 5, 2)
  assert.equal(refund, Math.floor(TOWER_TYPES.cannon.cost * 0.7))
  assert.equal(game.gold, goldAfterBuy + refund)
  assert.equal(towerAt(game, 5, 2), null)
  assert.ok(placeTower(game, 'dart', 5, 2), 'cell reusable after selling')
  assert.equal(sellTowerAt(game, 9, 9), 0, 'selling an empty cell refunds nothing')
})

test('wave 1 can be cleared with starting towers and pays gold', () => {
  const game = createGame()
  assert.ok(placeTower(game, 'dart', 11, 2))
  assert.ok(placeTower(game, 'dart', 11, 3))
  assert.ok(placeTower(game, 'dart', 5, 3))
  assert.equal(startWave(game), true)
  assert.equal(startWave(game), false, 'cannot start a second wave mid-wave')
  runWhileWave(game)
  assert.equal(game.phase, 'build')
  assert.equal(game.lives, START_LIVES)
  assert.equal(game.kills, 9)
  assert.ok(game.gold > START_GOLD - 150, 'kill rewards plus wave bonus landed')
})

test('leaked enemies cost lives and no gold', () => {
  const game = createGame()
  startWave(game)
  const goldBefore = game.gold
  runWhileWave(game)
  assert.equal(game.phase, 'build')
  assert.equal(game.kills, 0)
  assert.ok(game.lives < START_LIVES)
  assert.equal(game.lives, START_LIVES - 9)
  assert.ok(game.gold >= goldBefore, 'wave completion bonus still pays')
})

test('frost towers slow enemies', () => {
  const game = createGame()
  assert.ok(placeTower(game, 'frost', 11, 2))
  assert.ok(placeTower(game, 'dart', 11, 3))
  assert.ok(placeTower(game, 'dart', 5, 3))
  startWave(game)
  let sawSlow = false
  let t = 0
  while (game.phase === 'wave' && t < 120) {
    step(game, 1 / 60)
    t += 1 / 60
    if (game.enemies.some((e) => game.time < e.slowUntil)) sawSlow = true
  }
  assert.ok(sawSlow, 'at least one enemy should be slowed')
})

test('cannon splash damages groups', () => {
  const game = createGame()
  assert.ok(placeTower(game, 'cannon', 11, 2))
  assert.ok(placeTower(game, 'dart', 4, 3))
  startWave(game)
  runWhileWave(game)
  assert.equal(game.phase, 'build')
  assert.ok(game.kills > 0)
})

test('losing all lives ends the game and blocks further waves', () => {
  const game = createGame()
  game.lives = 1
  startWave(game)
  runWhileWave(game)
  assert.equal(game.phase, 'over')
  assert.equal(game.lives, 0)
  assert.equal(startWave(game), false)
})

test('clearing the final wave wins, then endless can continue', () => {
  const game = createGame()
  game.wave = WIN_WAVE - 1
  startWave(game)
  assert.equal(game.wave, WIN_WAVE)
  game.spawnQueue.length = 0
  game.enemies.length = 0
  step(game, 1 / 60)
  assert.equal(game.phase, 'won')
  assert.equal(continueEndless(game), true)
  assert.equal(game.phase, 'build')
  assert.equal(game.endless, true)
})

test('wave composition scales and bosses appear every tenth wave', () => {
  const wave1 = waveComposition(1, () => 0.99)
  assert.equal(wave1.length, 9)
  assert.ok(wave1.every((k) => k === 'normal'))
  const wave10 = waveComposition(10, () => 0.99)
  assert.equal(wave10.at(-1), 'boss')
  assert.ok(waveComposition(5, () => 0).includes('brute'))
  assert.ok(ROWS > 0 && COLS > 0)
})

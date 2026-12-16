import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createShoe,
  dealerShouldHit,
  handValue,
  isBlackjack,
  playDealer,
  resolveHand,
} from '../public/blackjack/engine.js'

const card = (rank, suit = 'spades') => ({ rank, suit })

test('handValue counts soft aces and demotes them before busting', () => {
  assert.deepEqual(handValue([card('A'), card('6')]), {
    total: 17,
    soft: true,
    bust: false,
  })
  assert.deepEqual(handValue([card('A'), card('A'), card('9')]), {
    total: 21,
    soft: true,
    bust: false,
  })
  assert.deepEqual(handValue([card('10'), card('7')]), {
    total: 17,
    soft: false,
    bust: false,
  })
  assert.deepEqual(handValue([card('10'), card('9'), card('2')]), {
    total: 21,
    soft: false,
    bust: false,
  })
  assert.deepEqual(handValue([card('10'), card('9'), card('5')]), {
    total: 24,
    soft: false,
    bust: true,
  })
})

test('isBlackjack only matches a two-card 21', () => {
  assert.equal(isBlackjack([card('A'), card('K')]), true)
  assert.equal(isBlackjack([card('A'), card('5'), card('5')]), false)
  assert.equal(isBlackjack([card('7'), card('7'), card('7')]), false)
})

test('dealer hits on 16, stands on 17, and stands on soft 17 by default', () => {
  assert.equal(dealerShouldHit([card('10'), card('6')]), true)
  assert.equal(dealerShouldHit([card('A'), card('5')]), true)
  assert.equal(dealerShouldHit([card('10'), card('7')]), false)
  assert.equal(dealerShouldHit([card('A'), card('6')]), false)
  assert.equal(dealerShouldHit([card('A'), card('2'), card('4')]), false)
})

test('dealer can hit soft 17 when that option is enabled', () => {
  assert.equal(dealerShouldHit([card('A'), card('6')], { hitSoft17: true }), true)
  assert.equal(dealerShouldHit([card('10'), card('7')], { hitSoft17: true }), false)
  assert.equal(dealerShouldHit([card('A'), card('7')], { hitSoft17: true }), false)
})

test('playDealer draws until 17 or more', () => {
  const shoe = [card('5'), card('2'), card('9')]
  const { hand } = playDealer([card('10'), card('6')], shoe)
  assert.deepEqual(hand.map((c) => c.rank), ['10', '6', '9'])
})

test('playDealer stands on soft 17 by default', () => {
  const shoe = [card('2')]
  const { hand } = playDealer([card('A'), card('6')], shoe)
  assert.equal(hand.length, 2)
})

test('resolveHand pays a player blackjack 3:2', () => {
  const result = resolveHand(
    [card('A'), card('K')],
    [card('10'), card('9')],
    100,
  )
  assert.equal(result.outcome, 'blackjack')
  assert.equal(result.delta, 150)
})

test('resolveHand pushes when both have blackjack', () => {
  const result = resolveHand(
    [card('A'), card('K')],
    [card('A'), card('Q')],
    100,
  )
  assert.equal(result.outcome, 'push')
  assert.equal(result.delta, 0)
})

test('resolveHand handles dealer blackjack, busts, and total comparison', () => {
  assert.equal(
    resolveHand([card('10'), card('9')], [card('A'), card('K')], 100).delta,
    -100,
  )
  assert.equal(
    resolveHand([card('10'), card('6'), card('9')], [card('10'), card('7')], 100).outcome,
    'lose',
  )
  assert.equal(
    resolveHand([card('10'), card('8')], [card('10'), card('6'), card('9')], 100).outcome,
    'win',
  )
  assert.equal(
    resolveHand([card('10'), card('9')], [card('10'), card('8')], 100).delta,
    100,
  )
  assert.equal(
    resolveHand([card('10'), card('8')], [card('10'), card('8')], 100).outcome,
    'push',
  )
})

test('createShoe builds six standard decks', () => {
  const shoe = createShoe(6, () => 0.5)
  assert.equal(shoe.length, 312)
  assert.equal(shoe.filter((c) => c.rank === 'A').length, 24)
  assert.equal(shoe.filter((c) => c.suit === 'hearts').length, 78)
})

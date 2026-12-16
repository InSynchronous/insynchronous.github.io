export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs']
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export const NUM_DECKS = 6
export const START_BANKROLL = 1000
export const MIN_BET = 10
export const BET_STEP = 10

export function rankValue(rank) {
  if (rank === 'A') return 11
  if (rank === 'K' || rank === 'Q' || rank === 'J') return 10
  return Number(rank)
}

export function handValue(cards) {
  let total = 0
  let aces = 0

  for (const card of cards) {
    const value = rankValue(card.rank)
    if (value === 11) aces++
    total += value
  }

  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }

  return {
    total,
    soft: aces > 0,
    bust: total > 21,
  }
}

export function isBlackjack(cards) {
  return cards.length === 2 && handValue(cards).total === 21
}

// Dealer stands on every 17 by default, including soft 17.
export function dealerShouldHit(cards, { hitSoft17 = false } = {}) {
  const value = handValue(cards)
  if (value.total < 17) return true
  if (value.total === 17 && value.soft && hitSoft17) return true
  return false
}

export function createShoe(decks = NUM_DECKS, rng = Math.random) {
  const cards = []
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit })
      }
    }
  }

  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = cards[i]
    cards[i] = cards[j]
    cards[j] = tmp
  }

  return cards
}

export function drawCard(shoe) {
  if (!shoe.length) throw new Error('Shoe is empty')
  return shoe.pop()
}

export function playDealer(hand, shoe, options = {}) {
  const nextHand = [...hand]
  const nextShoe = [...shoe]

  while (dealerShouldHit(nextHand, options)) {
    nextHand.push(drawCard(nextShoe))
  }

  return { hand: nextHand, shoe: nextShoe }
}

export function resolveHand(playerHand, dealerHand, bet) {
  const player = handValue(playerHand)
  const dealer = handValue(dealerHand)
  const playerBlackjack = isBlackjack(playerHand)
  const dealerBlackjack = isBlackjack(dealerHand)

  if (playerBlackjack && dealerBlackjack) {
    return {
      outcome: 'push',
      delta: 0,
      message: 'Push. Both have blackjack.',
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (playerBlackjack) {
    const profit = (bet * 3) / 2
    return {
      outcome: 'blackjack',
      delta: profit,
      message: `Blackjack pays 3:2. +${profit} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (dealerBlackjack) {
    return {
      outcome: 'lose',
      delta: -bet,
      message: `Dealer has blackjack. −${bet} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (player.bust) {
    return {
      outcome: 'lose',
      delta: -bet,
      message: `Bust with ${player.total}. −${bet} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (dealer.bust) {
    return {
      outcome: 'win',
      delta: bet,
      message: `Dealer busts with ${dealer.total}. +${bet} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (player.total > dealer.total) {
    return {
      outcome: 'win',
      delta: bet,
      message: `${player.total} beats ${dealer.total}. +${bet} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  if (player.total < dealer.total) {
    return {
      outcome: 'lose',
      delta: -bet,
      message: `${dealer.total} beats ${player.total}. −${bet} chips.`,
      playerTotal: player.total,
      dealerTotal: dealer.total,
    }
  }

  return {
    outcome: 'push',
    delta: 0,
    message: `Push at ${player.total}.`,
    playerTotal: player.total,
    dealerTotal: dealer.total,
  }
}

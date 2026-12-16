import {
  BET_STEP,
  MIN_BET,
  NUM_DECKS,
  START_BANKROLL,
  createShoe,
  dealerShouldHit,
  drawCard,
  handValue,
  isBlackjack,
  resolveHand,
} from './engine.js'

const STORAGE_KEY = 'ahsan-blackjack-v1'

const SUIT_SYMBOL = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
}

const SUIT_NAME = {
  spades: 'spades',
  hearts: 'hearts',
  diamonds: 'diamonds',
  clubs: 'clubs',
}

const $ = (id) => document.getElementById(id)

const els = {
  bankroll: $('bankroll'),
  record: $('record'),
  blackjacks: $('blackjacks'),
  shoeCount: $('shoeCount'),
  dealerHand: $('dealerHand'),
  dealerValue: $('dealerValue'),
  playerHand: $('playerHand'),
  playerValue: $('playerValue'),
  result: $('result'),
  betDown: $('betDown'),
  betUp: $('betUp'),
  betMax: $('betMax'),
  betValue: $('betValue'),
  dealBtn: $('dealBtn'),
  hitBtn: $('hitBtn'),
  standBtn: $('standBtn'),
  resetBtn: $('resetBtn'),
  year: $('year'),
}

let cardSeq = 0
let shoe = createShoe(NUM_DECKS)

const state = {
  bankroll: START_BANKROLL,
  bet: 100,
  wins: 0,
  losses: 0,
  pushes: 0,
  blackjacks: 0,
  phase: 'betting',
  player: [],
  dealer: [],
  holeHidden: false,
  result: null,
}

function maxBet() {
  if (state.bankroll < MIN_BET) return 0
  return Math.floor(state.bankroll / BET_STEP) * BET_STEP
}

function clampBet() {
  const max = maxBet()
  if (max === 0) {
    state.bet = 0
    return
  }
  state.bet = Math.min(Math.max(state.bet, MIN_BET), max)
  state.bet = Math.floor(state.bet / BET_STEP) * BET_STEP
  if (state.bet < MIN_BET) state.bet = MIN_BET
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (typeof saved !== 'object' || !saved) return
    if (Number.isFinite(saved.bankroll) && saved.bankroll >= 0) {
      state.bankroll = Math.floor(saved.bankroll)
    }
    if (Number.isFinite(saved.bet) && saved.bet >= 0) {
      state.bet = Math.floor(saved.bet)
    }
    for (const key of ['wins', 'losses', 'pushes', 'blackjacks']) {
      if (Number.isFinite(saved[key]) && saved[key] >= 0) {
        state[key] = Math.floor(saved[key])
      }
    }
  } catch {
    // Storage blocked or malformed. Keep the in-memory defaults.
  }
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        bankroll: state.bankroll,
        bet: state.bet,
        wins: state.wins,
        losses: state.losses,
        pushes: state.pushes,
        blackjacks: state.blackjacks,
      }),
    )
  } catch {
    // Storage blocked. Fine for this visit.
  }
}

function nextCard() {
  const card = drawCard(shoe)
  return { ...card, id: ++cardSeq }
}

function canBet() {
  return state.phase === 'betting' || state.phase === 'done'
}

function formatHand(cards) {
  if (!cards.length) return '—'
  const value = handValue(cards)
  if (isBlackjack(cards)) return 'Blackjack'
  if (value.bust) return `Bust (${value.total})`
  if (value.soft) return `Soft ${value.total}`
  return String(value.total)
}

function cardLabel(card) {
  const rank = card.rank === 'A' ? 'Ace' : card.rank === 'K' ? 'King' : card.rank === 'Q' ? 'Queen' : card.rank === 'J' ? 'Jack' : card.rank
  return `${rank} of ${SUIT_NAME[card.suit]}`
}

function renderHand(container, cards, hideIndex = -1) {
  const ids = new Set(cards.map((card) => String(card.id)))

  for (const child of [...container.children]) {
    if (!ids.has(child.dataset.id)) child.remove()
  }

  cards.forEach((card, i) => {
    const hidden = i === hideIndex
    let el = container.querySelector(`[data-id="${card.id}"]`)

    if (!el) {
      el = document.createElement('div')
      el.dataset.id = String(card.id)
      el.className = 'card card-enter'
      container.appendChild(el)
    }

    const face = hidden ? 'back' : `${card.rank}-${card.suit}`

    if (el.dataset.face !== face) {
      el.dataset.face = face
      el.classList.remove('card-back', 'card-red', 'card-black')

      if (hidden) {
        el.classList.add('card-back')
        el.setAttribute('role', 'img')
        el.setAttribute('aria-label', 'Face-down card')
        el.innerHTML = '<span class="card-back-mark" aria-hidden="true">A</span>'
      } else {
        const red = card.suit === 'hearts' || card.suit === 'diamonds'
        el.classList.add(red ? 'card-red' : 'card-black')
        el.setAttribute('role', 'img')
        el.setAttribute('aria-label', cardLabel(card))
        const symbol = SUIT_SYMBOL[card.suit]
        el.innerHTML =
          `<span class="card-corner" aria-hidden="true">` +
          `<span class="card-rank">${card.rank}</span>` +
          `<span class="card-suit">${symbol}</span>` +
          `</span>` +
          `<span class="card-center" aria-hidden="true">${symbol}</span>`
      }
    }
  })
}

function render() {
  const max = maxBet()
  const bettable = canBet()

  els.bankroll.textContent = state.bankroll.toLocaleString('en-US')
  els.record.textContent = `${state.wins}–${state.losses}–${state.pushes}`
  els.blackjacks.textContent = String(state.blackjacks)
  els.shoeCount.textContent = String(shoe.length)
  els.betValue.textContent = state.bet.toLocaleString('en-US')

  renderHand(els.dealerHand, state.dealer, state.holeHidden ? 1 : -1)
  renderHand(els.playerHand, state.player, -1)

  if (state.dealer.length && state.holeHidden) {
    els.dealerValue.textContent = `Showing ${state.dealer[0].rank}`
  } else {
    els.dealerValue.textContent = formatHand(state.dealer)
  }
  els.playerValue.textContent = formatHand(state.player)

  if (state.result) {
    els.result.textContent = state.result.message
    els.result.className = `result result-${state.result.outcome}`
    if (state.phase === 'done' && max === 0) {
      els.result.textContent += ' Out of chips. Reset the bankroll to play again.'
    }
  } else {
    els.result.textContent = 'Place a bet and deal.'
    els.result.className = 'result result-idle'
  }

  els.betDown.disabled = !bettable || max === 0 || state.bet <= MIN_BET
  els.betUp.disabled = !bettable || max === 0 || state.bet >= max
  els.betMax.disabled = !bettable || max === 0 || state.bet >= max

  els.dealBtn.disabled = !bettable || max === 0 || state.bet < MIN_BET || state.bet > max
  els.dealBtn.textContent = state.phase === 'done' ? 'Next hand' : 'Deal'

  els.hitBtn.disabled = state.phase !== 'player'
  els.standBtn.disabled = state.phase !== 'player'
  els.resetBtn.disabled = false
}

function adjustBet(delta) {
  if (!canBet()) return
  const max = maxBet()
  if (max === 0) return
  const base = state.bet || MIN_BET
  state.bet = Math.min(Math.max(base + delta, MIN_BET), max)
  state.bet = Math.floor(state.bet / BET_STEP) * BET_STEP
  if (state.bet < MIN_BET) state.bet = MIN_BET
  saveState()
  render()
}

function setMaxBet() {
  if (!canBet()) return
  const max = maxBet()
  if (max === 0) return
  state.bet = max
  saveState()
  render()
}

function finishRound() {
  state.holeHidden = false
  const playerValue = handValue(state.player)
  const playerNatural = isBlackjack(state.player)

  if (!playerNatural && !playerValue.bust) {
    while (dealerShouldHit(state.dealer)) {
      state.dealer.push(nextCard())
    }
  }

  const result = resolveHand(state.player, state.dealer, state.bet)
  state.result = result
  state.bankroll += result.delta

  if (result.outcome === 'blackjack') {
    state.wins++
    state.blackjacks++
  } else if (result.outcome === 'win') {
    state.wins++
  } else if (result.outcome === 'lose') {
    state.losses++
  } else {
    state.pushes++
  }

  state.phase = 'done'
  clampBet()
  saveState()
  render()
}

function deal() {
  if (!canBet()) return
  clampBet()
  if (state.bet < MIN_BET || state.bet > state.bankroll) return

  if (shoe.length < 52) shoe = createShoe(NUM_DECKS)

  state.player = [nextCard(), nextCard()]
  state.dealer = [nextCard(), nextCard()]
  state.holeHidden = true
  state.result = null
  state.phase = 'player'

  if (isBlackjack(state.player) || isBlackjack(state.dealer)) {
    finishRound()
    return
  }

  render()
}

function hit() {
  if (state.phase !== 'player') return
  state.player.push(nextCard())
  const value = handValue(state.player)

  if (value.bust) {
    finishRound()
    return
  }

  if (value.total === 21) {
    finishRound()
    return
  }

  render()
}

function stand() {
  if (state.phase !== 'player') return
  state.phase = 'dealer'
  finishRound()
}

function resetBankroll() {
  state.bankroll = START_BANKROLL
  state.bet = 100
  state.wins = 0
  state.losses = 0
  state.pushes = 0
  state.blackjacks = 0
  state.phase = 'betting'
  state.player = []
  state.dealer = []
  state.holeHidden = false
  state.result = null
  shoe = createShoe(NUM_DECKS)
  saveState()
  render()
}

els.betDown.addEventListener('click', () => adjustBet(-BET_STEP))
els.betUp.addEventListener('click', () => adjustBet(BET_STEP))
els.betMax.addEventListener('click', setMaxBet)
els.dealBtn.addEventListener('click', deal)
els.hitBtn.addEventListener('click', hit)
els.standBtn.addEventListener('click', stand)
els.resetBtn.addEventListener('click', resetBankroll)

loadState()
clampBet()
els.year.textContent = String(new Date().getFullYear())
render()

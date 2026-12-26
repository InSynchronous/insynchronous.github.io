// Chess bot engine: negamax alpha-beta with iterative deepening, quiescence
// search, a transposition table, and killer/history move ordering over
// chess.js. Evaluation is material + piece-square tables (king table
// interpolated between middlegame/endgame by remaining phase) + mobility +
// pawn structure (passed/isolated/doubled), rook-on-open-file and king
// shelter terms. Scores are centipawns from White's perspective.
//
// Search is time-capped: iterative deepening keeps the best move from the
// last completed iteration, so a timeout never yields a half-searched move
// and the position is always restored (make/undo is finally-guarded).

export const MATE = 100000

export const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
}

export const BOT_CONFIG = {
  easy: { maxDepth: 0, timeMs: 0, tieWindow: 0 },
  medium: { maxDepth: 4, timeMs: 450, tieWindow: 25 },
  hard: { maxDepth: 6, timeMs: 1400, tieWindow: 10 },
}

// Opening moves as from+to keys, used only to vary among near-equal moves.
const OPENING_KEYS = new Set([
  'e2e4', 'd2d4', 'g1f3', 'c2c4', 'g2g3', 'b2b3', 'c2c3',
  'e7e5', 'c7c5', 'e7e6', 'c7c6', 'd7d5', 'd7d6', 'g8f6', 'b8c6',
  'b1c3', 'f1c4', 'f1b5', 'f8c5', 'f8e7', 'e1g1', 'e8g8',
])

// Piece-square tables from White's perspective, listed rank 8 down to rank 1,
// files a to h. Black mirrors vertically.
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
}

const KING_EG = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
]

const PHASE_WEIGHTS = { n: 1, b: 1, r: 2, q: 4 }
const MAX_PHASE = 24
// Indexed by advancement: rank index 0 is rank 1, 7 is rank 8.
const PASSED_BONUS = [0, 0, 5, 10, 20, 35, 60, 0]
const MOBILITY_WEIGHT = { n: 4, b: 4, r: 2, q: 1 }
const KNIGHT_OFFSETS = [
  [1, 2], [2, 1], [2, -1], [1, -2],
  [-1, -2], [-2, -1], [-2, 1], [-1, 2],
]
const DIAGONALS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const STRAIGHTS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

const MAX_QDEPTH = 12
const TIMEOUT = Symbol('timeout')

function isInCheck(game) {
  return typeof game.inCheck === 'function' ? game.inCheck() : game.isCheck()
}

// Parse the FEN board field into a piece list plus a 64-square occupancy
// array (index 0 = a8, row-major). Cheaper than game.board() objects.
function parsePosition(game) {
  const pieces = []
  const occupancy = new Array(64).fill(null)
  // Fast path: chess.js exposes its 0x88 board internally. Reading it directly
  // avoids regenerating a FEN string at every evaluation leaf.
  if (Array.isArray(game._board) && game._board.length >= 128) {
    for (let r = 0; r < 8; r += 1) {
      for (let f = 0; f < 8; f += 1) {
        const cell = game._board[r * 16 + f]
        if (!cell || !cell.type) continue
        const rank = 7 - r
        const sq = r * 8 + f
        const piece = { type: cell.type, color: cell.color, file: f, rank, sq }
        pieces.push(piece)
        occupancy[sq] = piece
      }
    }
    return { pieces, occupancy }
  }
  let file = 0
  let rank = 7 // rank index: 0 = rank 1, 7 = rank 8
  for (const ch of game.fen()) {
    if (ch === ' ') break
    if (ch === '/') {
      rank -= 1
      file = 0
    } else if (ch >= '1' && ch <= '8') {
      file += Number(ch)
    } else {
      const type = ch.toLowerCase()
      const color = ch === type ? 'b' : 'w'
      const sq = (7 - rank) * 8 + file
      const piece = { type, color, file, rank, sq }
      pieces.push(piece)
      occupancy[sq] = piece
      file += 1
    }
  }
  return { pieces, occupancy }
}

function mobilityFor(piece, occupancy) {
  const { type, color, file, rank } = piece
  let count = 0
  const targetOk = (f, r) => {
    if (f < 0 || f > 7 || r < 0 || r > 7) return false
    const occ = occupancy[(7 - r) * 8 + f]
    return !occ || occ.color !== color
  }
  if (type === 'n') {
    for (const [df, dr] of KNIGHT_OFFSETS) {
      if (targetOk(file + df, rank + dr)) count += 1
    }
    return count
  }
  const dirs =
    type === 'b' ? DIAGONALS : type === 'r' ? STRAIGHTS : [...DIAGONALS, ...STRAIGHTS]
  for (const [df, dr] of dirs) {
    let f = file + df
    let r = rank + dr
    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const occ = occupancy[(7 - r) * 8 + f]
      if (!occ) {
        count += 1
      } else {
        if (occ.color !== color) count += 1
        break
      }
      f += df
      r += dr
    }
  }
  return count
}

export function evaluateBoard(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -MATE : MATE
  if (game.isDraw()) return 0
  return evaluatePosition(game)
}

// Static evaluation without terminal-state detection; search handles
// checkmate/stalemate from legal-move generation before calling this.
function evaluatePosition(game) {
  const { pieces, occupancy } = parsePosition(game)

  // Insufficient mating material is an automatic draw in search lines too.
  const hasMajorOrPawn = pieces.some(
    (p) => p.type === 'p' || p.type === 'r' || p.type === 'q',
  )
  if (!hasMajorOrPawn) {
    const minors = pieces.filter((p) => p.type !== 'k')
    if (minors.length <= 1) return 0
    const allBishops = minors.every((p) => p.type === 'b')
    if (allBishops) {
      const complexes = new Set(
        minors.map((p) => (p.file + p.rank) % 2),
      )
      if (complexes.size === 1) return 0
    }
  }

  let phase = 0
  for (const piece of pieces) phase += PHASE_WEIGHTS[piece.type] || 0
  const mgShare = phase / MAX_PHASE

  const pawns = { w: [], b: [] }
  const pawnFiles = { w: new Array(8).fill(0), b: new Array(8).fill(0) }
  const filesWithPawn = new Array(8).fill(false)
  const kings = {}
  let score = 0

  for (const piece of pieces) {
    const sign = piece.color === 'w' ? 1 : -1
    if (piece.type === 'p') {
      pawns[piece.color].push(piece)
      pawnFiles[piece.color][piece.file] += 1
      filesWithPawn[piece.file] = true
    }
    if (piece.type === 'k') kings[piece.color] = piece

    let pst
    if (piece.type === 'k') {
      const idx = piece.color === 'w' ? (7 - piece.rank) * 8 + piece.file : piece.rank * 8 + piece.file
      pst = PST.k[idx] * mgShare + KING_EG[idx] * (1 - mgShare)
    } else {
      const table = PST[piece.type]
      const idx = piece.color === 'w' ? (7 - piece.rank) * 8 + piece.file : piece.rank * 8 + piece.file
      pst = table[idx]
    }

    let bonus = pst
    const mobilityWeight = MOBILITY_WEIGHT[piece.type]
    if (mobilityWeight) {
      bonus += mobilityFor(piece, occupancy) * mobilityWeight
    }
    score += sign * (PIECE_VALUES[piece.type] + bonus)
  }

  // Bishop pair.
  const bishops = { w: 0, b: 0 }
  for (const piece of pieces) if (piece.type === 'b') bishops[piece.color] += 1
  if (bishops.w >= 2) score += 30
  if (bishops.b >= 2) score -= 30

  // Pawn structure: doubled, isolated, passed.
  for (const color of ['w', 'b']) {
    const sign = color === 'w' ? 1 : -1
    const enemy = color === 'w' ? 'b' : 'w'
    for (let f = 0; f < 8; f += 1) {
      if (pawnFiles[color][f] > 1) {
        score -= sign * (pawnFiles[color][f] - 1) * 12
      }
    }
    for (const pawn of pawns[color]) {
      const f = pawn.file
      const friendlyNear =
        pawnFiles[color][f - 1] > 0 || pawnFiles[color][f + 1] > 0
      if (!friendlyNear) score -= sign * 12
      const blocked = pawns[enemy].some((ep) => {
        if (Math.abs(ep.file - f) > 1) return false
        return color === 'w' ? ep.rank > pawn.rank : ep.rank < pawn.rank
      })
      if (!blocked) {
        const advancement = color === 'w' ? pawn.rank : 7 - pawn.rank
        score += sign * PASSED_BONUS[advancement]
      }
    }
  }

  // Rooks on open/semi-open files and on the seventh (relative) rank.
  for (const piece of pieces) {
    if (piece.type !== 'r') continue
    const sign = piece.color === 'w' ? 1 : -1
    if (!filesWithPawn[piece.file]) score += sign * 18
    else if (pawnFiles[piece.color][piece.file] === 0) score += sign * 9
    const seventh = piece.color === 'w' ? piece.rank === 6 : piece.rank === 1
    if (seventh) score += sign * 25
  }

  // King shelter: friendly pawns shielding the king, middlegame-weighted.
  if (mgShare > 0) {
    for (const color of ['w', 'b']) {
      const king = kings[color]
      if (!king) continue
      const sign = color === 'w' ? 1 : -1
      const shieldRank = color === 'w' ? king.rank + 1 : king.rank - 1
      let shelter = 0
      for (const pawn of pawns[color]) {
        if (pawn.rank === shieldRank && Math.abs(pawn.file - king.file) <= 1) {
          shelter += 1
        }
      }
      score += sign * shelter * 12 * mgShare
    }
  }

  return Math.round(score)
}

function sameMove(a, b) {
  return (
    a &&
    b &&
    a.from === b.from &&
    a.to === b.to &&
    (a.promotion || null) === (b.promotion || null)
  )
}

// chess.js verbose moves are far too slow for search: the Move constructor
// regenerates every legal move and both FENs for each move (~1.8ms/node in
// benchmarks). The internal _moves() list is ~25x cheaper and _makeMove/
// _undoMove apply those internal objects directly, exactly as the public
// move() does after matching. Fall back to the public API if a future
// chess.js removes the internals.
const BITS = { CAPTURE: 2, BIG_PAWN: 4, EP_CAPTURE: 8, PROMOTION: 16, KSIDE: 32, QSIDE: 64 }

function algebraicSquare(index) {
  return 'abcdefgh'[index & 7] + String(8 - (index >> 4))
}

function internalFlags(bitwise) {
  // Same letter order chess.js uses for its public flags string.
  let flags = ''
  if (bitwise & 1) flags += 'n'
  if (bitwise & BITS.CAPTURE) flags += 'c'
  if (bitwise & BITS.BIG_PAWN) flags += 'b'
  if (bitwise & BITS.EP_CAPTURE) flags += 'e'
  if (bitwise & BITS.PROMOTION) flags += 'p'
  if (bitwise & BITS.KSIDE) flags += 'k'
  if (bitwise & BITS.QSIDE) flags += 'q'
  return flags || 'n'
}

function toPublicMove(internal) {
  return {
    from: algebraicSquare(internal.from),
    to: algebraicSquare(internal.to),
    piece: internal.piece,
    captured: internal.captured || null,
    promotion: internal.promotion || null,
    flags: internalFlags(internal.flags),
    san: null,
    _internal: internal,
  }
}

export function legalMoves(game) {
  if (typeof game._moves === 'function') {
    return game._moves().map(toPublicMove)
  }
  return game
    .moves({ verbose: true })
    .map((move) => ({
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured || null,
      promotion: move.promotion || null,
      flags: move.flags,
      san: move.san,
      _internal: null,
    }))
}

// Quiescence only searches captures and promotions. Generating pseudo-legal
// moves and checking just those candidates is much cheaper than making
// chess.js filter every quiet move for legality first.
function legalTacticalMoves(game) {
  if (
    typeof game._moves === 'function' &&
    typeof game._isKingAttacked === 'function' &&
    typeof game._makeMove === 'function'
  ) {
    const us = game._turn
    const pseudo = game._moves({ legal: false })
    const out = []
    for (const internal of pseudo) {
      if (
        !(
          internal.flags &
          (BITS.CAPTURE | BITS.EP_CAPTURE | BITS.PROMOTION)
        )
      ) {
        continue
      }
      game._makeMove(internal)
      let legal
      try {
        legal = !game._isKingAttacked(us)
      } finally {
        game._undoMove()
      }
      if (legal) out.push(toPublicMove(internal))
    }
    return out
  }
  return legalMoves(game).filter((move) => move.captured || move.promotion)
}

// Returns true when the private make/undo pair was used.
function applyMove(game, move) {
  if (move._internal && typeof game._makeMove === 'function') {
    game._makeMove(move._internal)
    return true
  }
  game.move({
    from: move.from,
    to: move.to,
    ...(move.promotion ? { promotion: move.promotion } : {}),
  })
  return false
}

function undoApplied(game, usedPrivate) {
  if (usedPrivate) game._undoMove()
  else game.undo()
}

function moveKey(move) {
  return `${move.from}${move.to}${move.promotion || ''}`
}

function orderMoves(moves, state, ply, pvMove, ttMove) {
  const killers = state.killers[ply] || []
  const scored = moves.map((move) => {
    let score = 0
    if (sameMove(move, pvMove)) score = 3000000
    else if (sameMove(move, ttMove)) score = 2500000
    else if (move.captured) {
      score =
        1000000 +
        10 * PIECE_VALUES[move.captured] -
        Math.floor(PIECE_VALUES[move.piece] / 10)
    } else if (move.promotion) {
      score = move.promotion === 'q' ? 900000 : 500000 + PIECE_VALUES[move.promotion]
    } else {
      const killerIndex = killers.findIndex((k) => sameMove(move, k))
      if (killerIndex >= 0) score += 600000 - killerIndex * 100000
      score += Math.min(state.history.get(moveKey(move)) || 0, 400000)
    }
    if (move.san?.includes('#')) score += 20000
    else if (move.san?.includes('+')) score += 5000
    if (move.flags.includes('k') || move.flags.includes('q')) score += 3000
    return { move, score }
  })
  scored.sort((a, b) => b.score - a.score)
  return scored.map((entry) => entry.move)
}

function updateKillers(state, ply, move) {
  if (!state.killers[ply]) state.killers[ply] = []
  const list = state.killers[ply]
  if (!list.some((k) => sameMove(k, move))) {
    list.unshift({ from: move.from, to: move.to, promotion: move.promotion || null })
    if (list.length > 2) list.length = 2
  }
}

function checkDeadline(state) {
  if ((state.nodes & 255) === 0 && Date.now() > state.deadline) {
    throw TIMEOUT
  }
}

function mateScoreForStore(score, ply) {
  if (score > MATE - 1000) return score + ply
  if (score < -MATE + 1000) return score - ply
  return score
}

function mateScoreForRestore(score, ply) {
  if (score > MATE - 1000) return score - ply
  if (score < -MATE + 1000) return score + ply
  return score
}

function positionKey(game) {
  // Board + side to move + castling + en passant; clocks excluded so
  // transpositions reached in a different move order still hit.
  // chess.js maintains an incremental Zobrist hash updated by _makeMove
  // and _undoMove; use it when available instead of rebuilding a FEN string.
  if (game._hash !== undefined && game._hash !== null) return game._hash
  return game.fen().split(' ').slice(0, 4).join(' ')
}

function evaluateSideToMove(game) {
  const score = evaluatePosition(game)
  return game.turn() === 'w' ? score : -score
}

function quiescence(game, alpha, beta, ply, state, qdepth) {
  state.nodes += 1
  checkDeadline(state)

  const inCheck = isInCheck(game)
  if (inCheck && qdepth >= MAX_QDEPTH) return evaluateSideToMove(game)

  const moves = inCheck ? legalMoves(game) : legalTacticalMoves(game)
  if (moves.length === 0 && inCheck) {
    return -MATE + ply
  }

  let best = -Infinity
  let standPat = null
  if (!inCheck) {
    standPat = evaluateSideToMove(game)
    if (standPat >= beta) return standPat
    if (standPat > alpha) alpha = standPat
    best = standPat
    if (qdepth >= MAX_QDEPTH) return standPat
  }

  const candidates = moves
  const ordered = orderMoves(candidates, state, ply, null, null)

  for (const move of ordered) {
    if (!inCheck) {
      // Delta pruning: even winning this capture/promotion cannot raise
      // alpha by enough, so it cannot affect the result.
      const gain = PIECE_VALUES[move.captured || move.promotion] || 0
      if (standPat + gain + 200 < alpha) continue
    }
    const usedPrivate = applyMove(game, move)
    let score
    try {
      score = -quiescence(game, -beta, -alpha, ply + 1, state, qdepth + 1)
    } finally {
      undoApplied(game, usedPrivate)
    }
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

function alphaBeta(game, depth, alpha, beta, ply, state) {
  state.nodes += 1
  checkDeadline(state)

  if (depth <= 0) {
    return quiescence(game, alpha, beta, ply, state, 0)
  }

  const key = positionKey(game)
  const entry = state.tt.get(key)
  let ttMove = null
  if (entry) {
    ttMove = entry.move
    if (ply > 0 && entry.depth >= depth) {
      const score = mateScoreForRestore(entry.score, ply)
      if (entry.flag === 'exact') return score
      if (entry.flag === 'lower' && score >= beta) return score
      if (entry.flag === 'upper' && score <= alpha) return score
    }
  }

  const moves = legalMoves(game)
  if (moves.length === 0) {
    return isInCheck(game) ? -MATE + ply : 0
  }

  const ordered = orderMoves(moves, state, ply, null, ttMove)
  const originalAlpha = alpha
  let best = -Infinity
  let bestMove = null

  for (const move of ordered) {
    const usedPrivate = applyMove(game, move)
    let score
    try {
      score = -alphaBeta(game, depth - 1, -beta, -alpha, ply + 1, state)
    } finally {
      undoApplied(game, usedPrivate)
    }
    if (score > best) {
      best = score
      bestMove = move
    }
    if (score > alpha) alpha = score
    if (alpha >= beta) {
      if (!move.captured && !move.promotion) {
        updateKillers(state, ply, move)
        const historyKey = moveKey(move)
        state.history.set(
          historyKey,
          (state.history.get(historyKey) || 0) + depth * depth,
        )
      }
      break
    }
  }

  if (bestMove) {
    const flag = best <= originalAlpha ? 'upper' : best >= beta ? 'lower' : 'exact'
    state.tt.set(key, {
      depth,
      score: mateScoreForStore(best, ply),
      flag,
      move: {
        from: bestMove.from,
        to: bestMove.to,
        promotion: bestMove.promotion || null,
      },
    })
  }
  return best
}

function searchRoot(game, depth, state, pvMove) {
  const moves = legalMoves(game)
  const ordered = orderMoves(moves, state, 0, pvMove, null)
  let alpha = -Infinity
  let bestScore = -Infinity
  let bestMove = null
  const results = []

  for (const move of ordered) {
    const usedPrivate = applyMove(game, move)
    let score
    try {
      score = -alphaBeta(game, depth - 1, -Infinity, -alpha, 1, state)
    } finally {
      undoApplied(game, usedPrivate)
    }
    results.push({ move, score })
    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
    if (score > alpha) alpha = score
  }

  // Record the root result so transpositions back to this position reuse it.
  state.tt.set(positionKey(game), {
    depth,
    score: mateScoreForStore(bestScore, 0),
    flag: 'exact',
    move: {
      from: bestMove.from,
      to: bestMove.to,
      promotion: bestMove.promotion || null,
    },
  })

  return { move: bestMove, score: bestScore, results }
}

export function chooseBotMove(game, level = 'hard', options = {}) {
  const moves = legalMoves(game)
  if (moves.length === 0) return null

  // Easy stays easy: a random legal move, as before.
  if (level === 'easy') {
    const move = moves[Math.floor(Math.random() * moves.length)]
    if (options.stats) {
      options.stats.depth = 0
      options.stats.nodes = 0
      options.stats.score = null
    }
    return move
  }

  const config = BOT_CONFIG[level] || BOT_CONFIG.hard
  const maxDepth = options.maxDepth ?? config.maxDepth
  const timeMs = options.timeMs ?? config.timeMs
  const start = Date.now()
  const state = {
    deadline: start + timeMs,
    nodes: 0,
    killers: [],
    history: new Map(),
    tt: new Map(),
  }

  let completed = null
  let pvMove = null
  for (let depth = 1; depth <= maxDepth; depth += 1) {
    let result
    try {
      result = searchRoot(game, depth, state, pvMove)
    } catch (error) {
      if (error !== TIMEOUT) throw error
      break // discard the partial iteration; keep the last completed one
    }
    if (!result.move) break
    completed = { ...result, depth }
    pvMove = result.move
    if (Math.abs(result.score) > MATE - 10000) break // forced mate found
    if (Date.now() >= state.deadline) break
  }

  if (options.stats) {
    options.stats.depth = completed ? completed.depth : 0
    options.stats.nodes = state.nodes
    options.stats.score = completed ? completed.score : null
    options.stats.elapsedMs = Date.now() - start
    options.stats.timeMs = timeMs
  }

  if (!completed) {
    return moves[0]
  }

  // Variety among near-equal moves, preferring book moves early.
  let candidates = completed.results.filter(
    (entry) => entry.score >= completed.score - config.tieWindow,
  )
  if (candidates.length === 0) candidates = [{ move: completed.move }]
  if (game.history().length < 4) {
    const book = candidates.filter((entry) =>
      OPENING_KEYS.has(moveKey(entry.move)),
    )
    if (book.length > 0) candidates = book
  }
  return candidates[Math.floor(Math.random() * candidates.length)].move
}

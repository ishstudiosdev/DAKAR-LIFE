export type DamaSide = 0 | 1;
export type DamaPiece = { side: DamaSide; king: boolean };
export type DamaMove = { from: number; to: number; capture?: number };
export type DamaState = {
  board: (DamaPiece | null)[];
  turn: DamaSide;
  chainFrom: number | null;
  winner: DamaSide | null;
  moves: number;
};

const row = (i: number) => Math.floor(i / 8);
const col = (i: number) => i % 8;
const index = (r: number, c: number) => r * 8 + c;
const inside = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function newDama(): DamaState {
  const board: (DamaPiece | null)[] = Array(64).fill(null);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 8; c++)
      if ((r + c) % 2) board[index(r, c)] = { side: 1, king: false };
  for (let r = 5; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if ((r + c) % 2) board[index(r, c)] = { side: 0, king: false };
  return { board, turn: 0, chainFrom: null, winner: null, moves: 0 };
}

function pieceMoves(state: DamaState, from: number, capturesOnly = false): DamaMove[] {
  const piece = state.board[from];
  if (!piece) return [];
  const directions = piece.king ? [-1, 1] : [piece.side === 0 ? -1 : 1];
  const moves: DamaMove[] = [];
  for (const dr of directions)
    for (const dc of [-1, 1]) {
      const r = row(from) + dr, c = col(from) + dc;
      if (!inside(r, c)) continue;
      const near = index(r, c), occupant = state.board[near];
      if (!occupant && !capturesOnly) moves.push({ from, to: near });
      if (occupant && occupant.side !== piece.side) {
        const rr = r + dr, cc = c + dc;
        if (inside(rr, cc) && !state.board[index(rr, cc)])
          moves.push({ from, to: index(rr, cc), capture: near });
      }
    }
  return moves;
}

export function damaMoves(state: DamaState): DamaMove[] {
  if (state.winner !== null) return [];
  if (state.chainFrom !== null) return pieceMoves(state, state.chainFrom, true);
  const all = state.board.flatMap((piece, from) =>
    piece?.side === state.turn ? pieceMoves(state, from) : [],
  );
  const captures = all.filter((move) => move.capture !== undefined);
  return captures.length ? captures : all;
}

export function playDama(state: DamaState, chosen: DamaMove): DamaState {
  const move = damaMoves(state).find(
    (candidate) => candidate.from === chosen.from && candidate.to === chosen.to,
  );
  if (!move) return state;
  const board = state.board.map((piece) => (piece ? { ...piece } : null));
  const piece = board[move.from]!;
  board[move.from] = null;
  if (move.capture !== undefined) board[move.capture] = null;
  if ((piece.side === 0 && row(move.to) === 0) || (piece.side === 1 && row(move.to) === 7))
    piece.king = true;
  board[move.to] = piece;
  const provisional: DamaState = {
    board,
    turn: state.turn,
    chainFrom: move.capture === undefined ? null : move.to,
    winner: null,
    moves: state.moves + 1,
  };
  if (move.capture !== undefined && pieceMoves(provisional, move.to, true).length)
    return provisional;
  const next = (state.turn === 0 ? 1 : 0) as DamaSide;
  const completed = { ...provisional, turn: next, chainFrom: null };
  const hasOpponent = board.some((item) => item?.side === next);
  const canOpponentMove = hasOpponent && damaMoves(completed).length > 0;
  return canOpponentMove ? completed : { ...completed, winner: state.turn };
}

export const LUDO_COLORS = ["#e45845", "#3f8f61", "#e4ad35", "#4279bb"] as const;
export type LudoPlayer = 0 | 1 | 2 | 3;
export type LudoState = {
  players: 2 | 4;
  turn: LudoPlayer;
  die: number | null;
  tokens: number[][];
  winner: LudoPlayer | null;
  rolls: number;
  sixes: number;
};

export function newLudo(players: 2 | 4): LudoState {
  return {
    players,
    turn: 0,
    die: null,
    tokens: Array.from({ length: players }, () => [-1, -1, -1, -1]),
    winner: null,
    rolls: 0,
    sixes: 0,
  };
}

export function ludoLegalTokens(state: LudoState): number[] {
  if (state.die === null || state.winner !== null) return [];
  const die = state.die;
  return state.tokens[state.turn]
    .map((progress, token) => ({ progress, token }))
    .filter(({ progress }) =>
      progress === -1 ? die === 6 : progress < 57 && progress + die <= 57,
    )
    .map(({ token }) => token);
}

export function rollLudo(state: LudoState, die = 1 + Math.floor(Math.random() * 6)): LudoState {
  if (state.die !== null || state.winner !== null || die < 1 || die > 6) return state;
  const sixes = die === 6 ? (state.sixes ?? 0) + 1 : 0;
  if (sixes === 3)
    return {
      ...state,
      die: null,
      sixes: 0,
      rolls: state.rolls + 1,
      turn: ((state.turn + 1) % state.players) as LudoPlayer,
    };
  const rolled = { ...state, die, sixes, rolls: state.rolls + 1 };
  if (ludoLegalTokens(rolled).length) return rolled;
  return { ...rolled, die: null, sixes: 0, turn: ((state.turn + 1) % state.players) as LudoPlayer };
}

export function playLudo(state: LudoState, token: number): LudoState {
  if (!ludoLegalTokens(state).includes(token) || state.die === null) return state;
  const tokens = state.tokens.map((group) => [...group]);
  const progress = tokens[state.turn][token];
  const next = progress === -1 ? 0 : progress + state.die;
  tokens[state.turn][token] = next;
  let captured = false;
  if (next < 52) {
    const global = (state.turn * 13 + next) % 52;
    const safe = [0, 8, 13, 21, 26, 34, 39, 47].includes(global);
    if (!safe)
      tokens.forEach((group, player) => {
        if (player === state.turn) return;
        group.forEach((other, i) => {
          if (other >= 0 && other < 52 && (player * 13 + other) % 52 === global) {
            group[i] = -1;
            captured = true;
          }
        });
      });
  }
  const winner = tokens[state.turn].every((position) => position === 57)
    ? state.turn
    : null;
  const extraTurn = (state.die === 6 || captured || next === 57) && winner === null;
  return {
    ...state,
    tokens,
    die: null,
    winner,
    sixes: extraTurn && state.die === 6 ? state.sixes ?? 1 : 0,
    turn: extraTurn
      ? state.turn
      : (((state.turn + 1) % state.players) as LudoPlayer),
  };
}

export function ludoGlobal(player: number, progress: number) {
  return progress >= 0 && progress < 52 ? (player * 13 + progress) % 52 : null;
}

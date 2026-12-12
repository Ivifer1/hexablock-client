import type { SortCellViewDTO } from '../../application/dtos';
import type {
  OnlineBoard,
  OnlineBoardSnapshot,
  OnlineMatch,
  Participant,
} from '../../application/dtos/online/match';
import type { HexCoord } from '../../domain/topology/hex-coord';
import type { HexDirection } from '../../domain/topology/hex-direction';
import type { SortState } from '../../domain/variants/hexa-sort';
import type { CascadeAnimationFrame } from './sort-cascade-animator';

export function serializeSortBoard(
  state: SortState<HexCoord, HexDirection>,
): OnlineBoardSnapshot {
  return {
    cells: state.board.getOccupiedCells().map(entry => ({
      key: entry.coord.key,
      tokens: [...entry.content.tiles],
    })),
  };
}

export function buildOnlineBoardView(
  state: SortState<HexCoord, HexDirection>,
  canUndo: boolean,
  frame: CascadeAnimationFrame | null,
  isAnimating: boolean,
  lastPointsEarned: number | null,
): OnlineBoard {
  const { currentStack, board, moveCount, lastStacksCleared, lastCascadeDepth } = state;
  const clearedKeys = frame
    ? frame.clearedKeys
    : new Set(state.clearedStackCoords.map(c => c.key));
  return {
    moveCount,
    canUndo: !isAnimating && canUndo,
    isAnimating,
    cells: board.shape.allCoords().map(coord => ({
      key: coord.key,
      q: coord.q,
      r: coord.r,
      tiles: frame
        ? (frame.tilesByKey.get(coord.key) ?? [])
        : [...(board.getCell(coord)?.tiles ?? [])],
      previewState: 'NONE',
      justCleared: clearedKeys.has(coord.key),
    })),
    nextStack: {
      tiles: currentStack.tiles,
      topColor: currentStack.topColor() ?? null,
      height: currentStack.height,
    },
    activePlacement: frame ? frame.activePlacement : null,
    activeTransfer: frame ? frame.activeTransfer : null,
    activeClear: frame ? frame.activeClear : null,
    lastPointsEarned,
    lastStacksCleared,
    lastCascadeDepth,
  };
}

export function buildOpponentBoardView(
  match: OnlineMatch,
  other: Participant,
): readonly SortCellViewDTO[] | undefined {
  const coords = match.level.boardCells;
  if (!coords || coords.length === 0) return undefined;
  const tilesByKey = new Map<string, readonly string[]>();
  if (other.board) {
    for (const cell of other.board.cells) {
      tilesByKey.set(cell.key, cell.tokens);
    }
  }
  return coords.map(({ q, r }) => {
    const key = `${q},${r}`;
    return {
      key,
      q,
      r,
      tiles: tilesByKey.get(key) ?? [],
      previewState: 'NONE',
      justCleared: false,
    };
  });
}

export function resolveOnlineResult(
  match: OnlineMatch,
  user: string,
): 'win' | 'loss' | 'draw' | null {
  if (match.status !== 'finished') return null;
  if (match.winnerId === null) return 'draw';
  return match.winnerId === user ? 'win' : 'loss';
}

export function findMatchParticipant(match: OnlineMatch, user: string): Participant {
  const player = match.players.find(p => p.userId === user);
  if (!player) throw new Error('Not a participant');
  return player;
}

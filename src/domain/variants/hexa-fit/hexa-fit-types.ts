import type { BaseGameState } from '../../rules/game-state';
import type { ICoord } from '../../topology/icoord';

export type FitPieceColor =
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'blue';

export interface FitAxialCoord {
  readonly q: number;
  readonly r: number;
}

export interface FitCell {
  readonly pieceId: string;
  readonly color: FitPieceColor;
}

export interface FitPiece<TCoord extends ICoord> {
  readonly id: string;
  readonly color: FitPieceColor;
  readonly baseCoords: readonly TCoord[];
  readonly rotationSteps: number;
}

export interface FitPlacedPiece<TCoord extends ICoord> {
  readonly piece: FitPiece<TCoord>;
  readonly anchor: TCoord;
  readonly occupiedCoords: readonly TCoord[];
}

export type FitMove<TCoord extends ICoord> =
  | {
      readonly kind: 'place';
      readonly pieceId: string;
      readonly anchor: TCoord;
      readonly rotationSteps?: number;
    }
  | {
      readonly kind: 'remove';
      readonly pieceId: string;
    }
  | {
      readonly kind: 'rotate-tray';
      readonly pieceId: string;
      readonly steps: number;
    };

export interface FitStarThreshold {
  readonly stars: 2 | 3;
  readonly maxMoves: number;
  readonly maxSeconds: number;
}

export interface FitLevelPieceSpec {
  readonly id: string;
  readonly color: FitPieceColor;
  readonly cells: readonly FitAxialCoord[];
}

export interface FitSolutionStep {
  readonly pieceId: string;
  readonly anchor: FitAxialCoord;
  readonly rotationSteps: number;
}

export interface HexaFitLevelConfig {
  readonly levelNumber: number;
  readonly id: string;
  readonly name: {
    readonly es: string;
    readonly en: string;
  };
  readonly boardCells: readonly FitAxialCoord[];
  readonly pieces: readonly FitLevelPieceSpec[];
  readonly stars: readonly FitStarThreshold[];
  readonly solution?: readonly FitSolutionStep[];
}

export interface FitTurnTelemetry {
  readonly lastAction: 'none' | 'place' | 'remove' | 'rotate-tray';
  readonly lastPieceId: string | null;
  readonly lastPieceSize: number;
  readonly adjacentContacts: number;
  readonly previousCoverageRatio: number;
  readonly currentCoverageRatio: number;
}

export interface FitState<TCoord extends ICoord, TDirection>
  extends BaseGameState<FitCell, TCoord, TDirection> {
  readonly levelNumber: number;
  readonly levelId: string;
  readonly trayPieces: readonly FitPiece<TCoord>[];
  readonly placedPieces: readonly FitPlacedPiece<TCoord>[];
  readonly starThresholds: readonly FitStarThreshold[];
  readonly elapsedSeconds: number;
  readonly telemetry: FitTurnTelemetry;
}

export const FIT_EVENT_TYPES = {
  PIECE_PLACED: 'fit:piece-placed',
  PIECE_REMOVED: 'fit:piece-removed',
  PIECE_ROTATED: 'fit:piece-rotated',
  FIGURE_COMPLETED: 'fit:figure-completed',
} as const;

export const FIT_PIECE_PALETTE: readonly FitPieceColor[] = Object.freeze([
  'cyan',
  'emerald',
  'amber',
  'rose',
  'violet',
  'blue',
]);

export function normalizeFitRotation(steps: number): number {
  return ((steps % 6) + 6) % 6;
}

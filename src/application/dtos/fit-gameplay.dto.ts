import type { GameId } from './game-hud.dto';
import type { CellPreviewState, TrayCellOffsetDTO } from './gameplay.dto';

export interface FitCellViewDTO {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  readonly pieceId: string | null;
  readonly color: string | null;
  readonly preview: CellPreviewState;
}

export interface FitPieceViewDTO {
  readonly id: string;
  readonly color: string;
  readonly rotationSteps: number;
  readonly cells: readonly TrayCellOffsetDTO[];
  readonly isSelected: boolean;
}

export interface FitStarThresholdViewDTO {
  readonly stars: 2 | 3;
  readonly maxMoves: number;
  readonly maxSeconds: number;
}

export interface FitPlayViewDTO {
  readonly gameId: GameId;
  readonly accentColor: string;
  readonly levelNumber: number;
  readonly totalLevels: number;
  readonly levelNameEs: string;
  readonly levelNameEn: string;
  readonly score: number;
  readonly moveCount: number;
  readonly coveredCells: number;
  readonly totalCells: number;
  readonly cells: readonly FitCellViewDTO[];
  readonly trayPieces: readonly FitPieceViewDTO[];
  readonly selectedPieceId: string | null;
  readonly starThresholds: readonly FitStarThresholdViewDTO[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly isPaused: boolean;
  readonly isWon: boolean;
  readonly starsEarned?: number;
  readonly feedbackBadgeText: string | null;
  readonly feedbackTier: 'normal' | 'combo' | 'super' | 'mega';
  readonly feedbackNonce: number;
}

import type { GameId } from './game-hud.dto';
import type { CellPreviewState } from './gameplay.dto';

export interface SortCellViewDTO {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  /** Bottom-to-top tile color keys inside this cell's stack. Empty array when cell is empty. */
  readonly tiles: readonly string[];
  readonly previewState: CellPreviewState;
  readonly justCleared: boolean;
}

export interface SortStackViewDTO {
  readonly tiles: readonly string[];
  readonly topColor: string | null;
  readonly height: number;
}

export interface SortTransferAnimationDTO {
  readonly id: string;
  readonly fromQ: number;
  readonly fromR: number;
  readonly toQ: number;
  readonly toR: number;
  readonly fromStartHeight: number;
  readonly toStartHeight: number;
  readonly color: string;
  readonly count: number;
}

export interface SortClearAnimationDTO {
  readonly id: string;
  readonly q: number;
  readonly r: number;
  readonly baseHeight: number;
  readonly color: string;
  readonly count: number;
  readonly tiles?: readonly string[];
  readonly badgeText?: string;
}

export interface SortPlacementAnimationDTO {
  readonly id: string;
  readonly q: number;
  readonly r: number;
  readonly tiles: readonly string[];
}

export interface SortPlayViewDTO {
  readonly gameId: GameId;
  readonly titleKey: string;
  readonly accentColor: string;
  readonly levelNumber: number;
  readonly totalLevels: number;
  readonly goalsCompleted: number;
  readonly goalTarget: number;
  readonly clearThreshold: number;
  readonly score: number;
  readonly bestScore: number;
  readonly moveCount: number;
  readonly isPaused: boolean;
  readonly isWon: boolean;
  readonly isLost: boolean;
  readonly canUndo: boolean;
  readonly isAnimating: boolean;
  readonly cells: readonly SortCellViewDTO[];
  readonly nextStack: SortStackViewDTO;
  readonly activePlacement: SortPlacementAnimationDTO | null;
  readonly activeTransfer: SortTransferAnimationDTO | null;
  readonly activeClear: SortClearAnimationDTO | null;
  readonly lastPointsEarned: number | null;
  readonly lastStacksCleared: number;
  readonly lastCascadeDepth: number;
}

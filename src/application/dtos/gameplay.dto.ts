import type { GameId } from './game-hud.dto';

export type CellPreviewState = 'NONE' | 'VALID' | 'INVALID';

export interface BoardCellViewDTO {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  readonly color: string | null;
  readonly previewState: CellPreviewState;
  readonly justCleared: boolean;
}

export interface TrayCellOffsetDTO {
  readonly q: number;
  readonly r: number;
}

export interface TrayPieceViewDTO {
  readonly trayIndex: number;
  readonly id: string;
  readonly color: string;
  readonly cells: readonly TrayCellOffsetDTO[];
  readonly isSelected: boolean;
}

export interface GamePlayViewDTO {
  readonly gameId: GameId;
  readonly titleKey: string;
  readonly accentColor: string;
  readonly score: number;
  readonly bestScore: number;
  readonly streak: number;
  readonly isPaused: boolean;
  readonly isGameOver: boolean;
  readonly isNewBest: boolean;
  readonly cells: readonly BoardCellViewDTO[];
  readonly tray: readonly (TrayPieceViewDTO | null)[];
  readonly selectedTrayIndex: number | null;
  readonly lastPointsEarned: number | null;
  readonly lastLinesCleared: number;
  readonly moveCount: number;
}

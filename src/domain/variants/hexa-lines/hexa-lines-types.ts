import type { BaseGameState } from '../../rules/game-state';
import type { ICoord } from '../../topology/icoord';

/**
 * Palette of cell colors used in Lines variants.
 */
export type HexaLinesColor =
  | 'cyan'
  | 'amber'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'blue';

/**
 * Geometry-agnostic polyomino / poly-hex piece definition.
 */
export interface LinesPiece<TCoord extends ICoord> {
  readonly id: string;
  readonly color: HexaLinesColor;
  readonly relativeCoords: readonly TCoord[];
}

/**
 * Player move: place the tray piece at `trayIndex` anchored at `anchor`.
 */
export interface LinesMove<TCoord extends ICoord> {
  readonly trayIndex: number;
  readonly anchor: TCoord;
  readonly rotationSteps?: number;
}

/**
 * Immutable game state snapshot for any Lines geometry (Hexagon, Triangle, Square).
 */
export interface LinesState<TCoord extends ICoord, TDirection>
  extends BaseGameState<HexaLinesColor, TCoord, TDirection> {
  readonly tray: readonly (LinesPiece<TCoord> | null)[];
  readonly streak: number;
  readonly lastPlacedCellCount: number;
}

export const LINES_EVENT_TYPES = Object.freeze({
  LINES_CLEARED: 'LINES_CLEARED',
  TRAY_REFILLED: 'TRAY_REFILLED',
});

export const DEFAULT_TRAY_SIZE = 3;

/**
 * Framework-free, geometry-agnostic 2D board view models (Application Layer).
 *
 * Represents any regular or irregular board (hexagonal, triangular, square)
 * projected into 2D board coordinates so presentation and UI components remain
 * decoupled from concrete grid geometries and game variants.
 */

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface BoardBounds {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Open union representing the logical lifecycle state of a cell (e.g. empty,
 * occupied, blocked). Open for OCP so cell State-pattern implementations can
 * introduce custom states without modifying core DTOs.
 */
export type CellState = 'empty' | 'occupied' | 'blocked' | (string & {});

/**
 * Open union representing transient visual highlights on a cell (selection,
 * valid/invalid placement preview, combo highlight, etc.).
 */
export type CellHighlightState =
  | 'none'
  | 'selected'
  | 'preview-valid'
  | 'preview-invalid'
  | 'highlighted'
  | (string & {});

export interface BoardCellViewDTO<TCellVisual = unknown> {
  readonly coordKey: string;
  readonly center: Point2D;
  readonly vertices: readonly Point2D[];
  readonly radius: number;
  readonly occupied: boolean;
  readonly cellState: CellState;
  readonly visual: TCellVisual | undefined;
  readonly highlight: CellHighlightState;
  readonly interactive: boolean;
}

export interface BoardViewDTO<TCellVisual = unknown> {
  readonly geometryId: string;
  readonly cells: readonly BoardCellViewDTO<TCellVisual>[];
  readonly bounds: BoardBounds;
  readonly cellCount: number;
  readonly occupiedCount: number;
}

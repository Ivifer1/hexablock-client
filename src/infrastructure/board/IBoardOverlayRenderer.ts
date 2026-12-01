import type { ReactNode } from 'react';
import type { BoardViewDTO } from '../../application/value-objects/board-view.dto';
import type { Theme } from '../theme';

export interface BoardOverlayRenderContext<TCellVisual = unknown> {
  readonly board: BoardViewDTO<TCellVisual>;
  readonly theme: Theme;
  readonly accentColor: string;
}

/**
 * IBoardOverlayRenderer<TCellVisual> (GoF Strategy - Infrastructure Layer)
 *
 * Renders optional SVG layers in board coordinate space either behind or above
 * the board cells (e.g. Fit silhouette contour, inter-cell piece connectors,
 * or line-completion highlights) without coupling GameBoardView to any mode.
 */
export interface IBoardOverlayRenderer<TCellVisual = unknown> {
  renderOverlay(context: BoardOverlayRenderContext<TCellVisual>): ReactNode;
}

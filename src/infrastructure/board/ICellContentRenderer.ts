import type { ReactNode } from 'react';
import type { BoardCellViewDTO } from '../../application/value-objects/board-view.dto';
import type { Theme } from '../theme';

export interface CellContentRenderContext<TCellVisual> {
  readonly cell: BoardCellViewDTO<TCellVisual>;
  readonly theme: Theme;
  readonly accentColor: string;
}

/**
 * ICellContentRenderer<TCellVisual> (GoF Strategy - Infrastructure Layer)
 *
 * Renders the variant-specific visual content inside a single BoardCellView
 * (solid color tile, numbered token, color stack, piece silhouette) without
 * modifying BoardCellView or GameBoardView.
 */
export interface ICellContentRenderer<TCellVisual = unknown> {
  renderContent(context: CellContentRenderContext<TCellVisual>): ReactNode;
}

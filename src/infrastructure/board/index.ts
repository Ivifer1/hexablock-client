export { BoardCellView } from './BoardCellView';
export type { BoardCellViewProps } from './BoardCellView';
export { BoardSurfaceCard } from './BoardSurfaceCard';
export type { BoardSurfaceCardProps } from './BoardSurfaceCard';
export {
  STANDARD_HEX_CORNER_RADIUS_RATIO,
  boardPointToScreenPoint,
  buildPointyHexVertices,
  buildRoundedHexPath,
  buildRoundedPolygonPath,
  computeBoardViewport,
  formatPolygonPoints,
  screenPointToBoardPoint,
} from './BoardViewportMath';
export type { BoardViewportMetrics } from './BoardViewportMath';
export { DefaultCellContentRenderer } from './DefaultCellContentRenderer';
export {
  HEX_EMPTY_STROKE_WIDTH,
  HEX_FILLED_STROKE_WIDTH,
  isDarkTheme,
  resolveEmptyHexStyle,
  resolveFilledHexStyle,
} from './HexCellStyle';
export type { HexSurfaceStyle } from './HexCellStyle';
export { GameBoardView } from './GameBoardView';
export type { GameBoardViewProps } from './GameBoardView';
export type {
  BoardOverlayRenderContext,
  IBoardOverlayRenderer,
} from './IBoardOverlayRenderer';
export type {
  CellContentRenderContext,
  ICellContentRenderer,
} from './ICellContentRenderer';
export { CellShapeProvider, useCellShape } from './CellShapeContext';
export type { CellShapeProviderProps } from './CellShapeContext';
export {
  CircleCellShapeRenderer,
  DEFAULT_CIRCLE_RADIUS_SCALE,
} from './CircleCellShapeRenderer';
export type { CircleCellShapeRendererOptions } from './CircleCellShapeRenderer';
export { CircleCellShapeStrategy } from './CircleCellShapeStrategy';
export { HexCellShapeStrategy } from './HexCellShapeStrategy';
export type {
  CellPrimitiveStyleProps,
  ICellGeometryShapeStrategy,
} from './ICellGeometryShapeStrategy';
export type { CellShapeRenderContext, ICellShapeRenderer } from './ICellShapeRenderer';
export { PolygonCellShapeRenderer } from './PolygonCellShapeRenderer';
export type {
  CellSurfaceStyle,
  CellSurfaceStyleResolver,
  CellVisualSurface,
  PolygonCellShapeRendererOptions,
} from './PolygonCellShapeRenderer';
export {
  ConnectedPieceOverlayRenderer,
  NUMERIC_TILE_PALETTE,
  NumericTileContentRenderer,
  SolidTileContentRenderer,
  StackedTileContentRenderer,
  createNumericTileVisual,
  resolveNumericTilePalette,
} from './renderers';
export type {
  ConnectedCellVisual,
  ConnectedPieceOverlayRendererOptions,
  NumericTilePaletteEntry,
  NumericTileVisual,
  SolidTileContentRendererOptions,
  SolidTileVisual,
  StackedTileContentRendererOptions,
  StackedTileVisual,
} from './renderers';

export {
  CompletedLinesDetectorService,
  type CompletedLinesResult,
} from './completed-lines-detector.service';
export { HexLinesGeometryStrategy } from './hex-lines-geometry.strategy';
export {
  HEX_LINES_PIECE_CATALOG,
  HexLinesPieceCatalogFactory,
} from './hexa-lines-piece-catalog';
export { LinesProgressModel } from './hexa-lines-progress.model';
export { LinesRules, type LinesRulesConfig } from './hexa-lines-rules';
export { LinesScoringPolicy, type LinesScoringConfig } from './hexa-lines-scoring.policy';
export {
  DEFAULT_TRAY_SIZE,
  LINES_EVENT_TYPES,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from './hexa-lines-types';
export {
  HEXA_LINES_BOARD_RADIUS,
  HexaLinesVariantFactory,
  type HexaLinesVariantFactoryConfig,
} from './hexa-lines-variant.factory';
export type { ILinesGeometryStrategy } from './ilines-geometry.strategy';
export type { IPieceCatalogFactory } from './ipiece-catalog-factory';
export { LinesPieceBuilder } from './lines-piece-builder';
export {
  DEFAULT_LINES_QUOTA_STAGES,
  QuotaLinesPieceSource,
  type QuotaLinesPieceSourceConfig,
  type TrayQuotaStage,
} from './quota-lines-piece-source';

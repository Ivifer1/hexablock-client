export * from './hexa-relic-types';
export { buildBlindForStage, buildBoardShapeForLevel } from './hexa-relic-blinds';
export { detectBestRelicPattern } from './pattern-detector.service';
export {
  RELIC_CATALOG,
  findRelicById,
  createRelicScoringModifier,
  type RelicCatalogEntry,
  type RelicEvalContext,
} from './relic-catalog';
export {
  RELIC_POWERUP_IDS,
  WildPaintPowerUp,
  DoubleHandPowerUp,
  FrostBreakerPowerUp,
  ShuffleHandPowerUp,
  createRelicPowerUpRegistry,
} from './hexa-relic-powerups';
export { createHexaRelicScoringPolicy } from './hexa-relic-scoring.policy';
export { HexaRelicProgressModel } from './hexa-relic-progress.model';
export { HexaRelicRules } from './hexa-relic-rules';
export { generateShopState } from './hexa-relic-shop.service';
export { HexaRelicTileSource } from './hexa-relic-tile-source';
export {
  HexaRelicVariantFactory,
  type HexaRelicSessionBundle,
} from './hexa-relic-variant.factory';

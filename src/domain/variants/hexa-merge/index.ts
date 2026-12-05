export { MergeTile } from './merge-tile';
export {
  DEFAULT_MILESTONE_TARGET,
  MERGE_EVENT_TYPES,
  type HexaMergeRulesConfig,
  type MergeMove,
  type MergeState,
  type MergeTileMovement,
} from './hexa-merge-types';
export type { IMergeSlideGeometryStrategy } from './imerge-slide-geometry.strategy';
export { HexMergeSlideGeometryStrategy } from './hex-merge-slide-geometry.strategy';
export {
  LineSlideResolverService,
  type LineSlideMovement,
  type LineSlideResult,
} from './line-slide-resolver.service';
export {
  DEFAULT_FOUR_TILE_PROBABILITY,
  HexaMergeTileSource,
} from './hexa-merge-tile-source';
export { HexaMergeRules, type HexaMergeRulesDeps } from './hexa-merge-rules';
export { HexaMergeScoringPolicy } from './hexa-merge-scoring.policy';
export { HexaMergeProgressModel } from './hexa-merge-progress.model';
export {
  HEXA_MERGE_BOARD_RADIUS,
  HEXA_MERGE_INITIAL_TILE_COUNT,
  HexaMergeVariantFactory,
  type HexaMergeVariantFactoryConfig,
} from './hexa-merge-variant.factory';

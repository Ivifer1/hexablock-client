import type { BaseGameState } from '../../rules/game-state';
import type { ICoord } from '../../topology/icoord';
import type { MergeTile } from './merge-tile';

export const DEFAULT_MILESTONE_TARGET = 2048;

export const MERGE_EVENT_TYPES = {
  TILES_MOVED: 'merge:tiles-moved',
  TILES_MERGED: 'merge:tiles-merged',
  TILE_SPAWNED: 'merge:tile-spawned',
  MILESTONE_REACHED: 'merge:milestone-reached',
} as const;

export interface MergeMove<TDirection> {
  readonly direction: TDirection;
}

export interface HexaMergeRulesConfig {
  /** Target milestone value that triggers the first celebration banner (default 2048). */
  readonly milestoneTarget?: number;
  /** When true, reaching milestoneTarget transitions the game to WON instead of endless play. */
  readonly stopOnTarget?: boolean;
}

export interface MergeTileMovement {
  readonly fromKey: string;
  readonly toKey: string;
  readonly value: number;
  readonly merged: boolean;
}

/**
 * Immutable game state snapshot for Hexa Merge (FR-019..FR-024).
 */
export interface MergeState<TCoord extends ICoord, TDirection>
  extends BaseGameState<MergeTile, TCoord, TDirection> {
  readonly highestTile: number;
  readonly unlockedMilestones: readonly number[];
  readonly lastTurnMergeScore: number;
  readonly mergeChainCount: number;
  readonly lastMovements: readonly MergeTileMovement[];
  readonly lastMergedKeys: readonly string[];
  readonly lastSpawnedKey: string | null;
  readonly lastMilestoneReached: number | null;
}

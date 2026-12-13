import type { BoardViewDTO } from './board-view.dto';
import type { GameId } from './game-hud.dto';

/**
 * Application-layer slide direction DTO decoupling IMergeGamePlayController
 * from domain topology enum HexDirection (DIP).
 */
export type MergeSlideDirectionDTO =
  | 'EAST'
  | 'NORTHEAST'
  | 'NORTHWEST'
  | 'WEST'
  | 'SOUTHWEST'
  | 'SOUTHEAST';

/**
 * Presentation-layer numeric tile visual payload.
 * Structurally compatible with infrastructure's NumericTileVisual without
 * coupling application or adapters to React/SVG infrastructure types.
 */
export interface NumericTileVisualDTO {
  readonly value: number;
  readonly fill: string;
  readonly stroke: string;
  readonly textColor?: string;
}

/**
 * Single tile displacement produced by a Hexa Merge slide turn.
 */
export interface MergeTileSlideDTO {
  readonly fromKey: string;
  readonly toKey: string;
  readonly value: number;
  readonly fill: string;
  readonly stroke: string;
  readonly textColor?: string;
  readonly merged: boolean;
}

/**
 * Tile removed during an Undo transition (the tile that spawned on the undone turn).
 */
export interface MergeDespawnedTileDTO {
  readonly coordKey: string;
  readonly value: number;
  readonly fill: string;
  readonly stroke: string;
  readonly textColor?: string;
}

/**
 * Immutable animation telemetry for the most recent valid Hexa Merge turn
 * (forward slide/merge/spawn or reverse undo).
 */
export interface MergeTurnTransitionDTO {
  readonly sequenceId: number;
  readonly slides: readonly MergeTileSlideDTO[];
  readonly mergedKeys: readonly string[];
  readonly spawnedKey: string | null;
  readonly despawnedTile?: MergeDespawnedTileDTO | null;
}

/**
 * Immutable view model for the Hexa Merge gameplay screen (FR-019..FR-024).
 */
export interface MergePlayViewDTO {
  readonly gameId: GameId;
  readonly titleKey: string;
  readonly accentColor: string;
  readonly board: BoardViewDTO<NumericTileVisualDTO>;
  readonly score: number;
  readonly bestScore: number;
  readonly highestTile: number;
  readonly moveCount: number;
  readonly canUndo: boolean;
  readonly isPaused: boolean;
  readonly isGameOver: boolean;
  readonly isNewBest: boolean;
  readonly lastPointsEarned: number | null;
  readonly mergeChainCount?: number;
  readonly milestoneBannerValue: number | null;
  readonly turnTransition?: MergeTurnTransitionDTO | null;
}

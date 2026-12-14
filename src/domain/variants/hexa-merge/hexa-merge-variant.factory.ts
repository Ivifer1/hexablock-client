import { BoardBuilder } from '../../board/board-builder';
import { UndoLimit } from '../../engine/undo-limit';
import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { SeededRandom } from '../../random/seeded-random';
import { EndlessScoreProgressModel } from '../../rules/endless-score-progress.model';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { IGameVariantFactory } from '../../rules/igame-variant-factory';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { IScoringPolicy } from '../../rules/iscoring-policy';
import type { IBoardShape } from '../../topology/board-shape';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { HexGeometryFactory } from '../../topology/hex-geometry-factory';
import type { ITopology } from '../../topology/itopology';
import { HexMergeSlideGeometryStrategy } from './hex-merge-slide-geometry.strategy';
import { HexaMergeRules } from './hexa-merge-rules';
import { HexaMergeScoringPolicy } from './hexa-merge-scoring.policy';
import {
  DEFAULT_FOUR_TILE_PROBABILITY,
  HexaMergeTileSource,
} from './hexa-merge-tile-source';
import type { HexaMergeRulesConfig, MergeMove, MergeState } from './hexa-merge-types';
import type { MergeTile } from './merge-tile';

export const HEXA_MERGE_BOARD_RADIUS = 2;
export const HEXA_MERGE_INITIAL_TILE_COUNT = 2;
const DEFAULT_SEED = 1;

export interface HexaMergeVariantFactoryConfig {
  readonly boardRadius?: number;
  readonly initialTileCount?: number;
  readonly fourTileProbability?: number;
  readonly rulesConfig?: HexaMergeRulesConfig;
}

/**
 * HexaMergeVariantFactory (GoF Abstract Factory implementing IGameVariantFactory)
 *
 * Produces the coherent Hexa Merge family:
 * - Radius-2 regular hexagonal board (19 cells) via HexGeometryFactory.
 * - HexMergeSlideGeometryStrategy plugged into geometry-agnostic HexaMergeRules.
 * - HexaMergeTileSource (90% 2 / 10% 4) with injected IRandom.
 * - UndoLimit.singleMove() (1-move Memento undo, FR-023) and reusable EndlessScoreProgressModel.
 */
export class HexaMergeVariantFactory
  implements
    IGameVariantFactory<
      MergeTile,
      MergeMove<HexDirection>,
      MergeState<HexCoord, HexDirection>,
      MergeTile,
      HexCoord,
      HexDirection
    >
{
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly slideGeometry = new HexMergeSlideGeometryStrategy();
  private readonly boardRadius: number;
  private readonly initialTileCount: number;
  private readonly fourTileProbability: number;
  private readonly rulesConfig?: HexaMergeRulesConfig;

  public constructor(config: HexaMergeVariantFactoryConfig = {}) {
    this.boardRadius = config.boardRadius ?? HEXA_MERGE_BOARD_RADIUS;
    this.initialTileCount = config.initialTileCount ?? HEXA_MERGE_INITIAL_TILE_COUNT;
    this.fourTileProbability = config.fourTileProbability ?? DEFAULT_FOUR_TILE_PROBABILITY;
    this.rulesConfig = config.rulesConfig;
  }

  public createBoardShape(): IBoardShape<HexCoord> {
    return this.geometryFactory.createRegularShape(this.boardRadius);
  }

  public createTopology(): ITopology<HexCoord, HexDirection> {
    return this.geometryFactory.createTopology();
  }

  public createPieceSource(random?: IRandom): IPieceSource<MergeTile> {
    return new HexaMergeTileSource(
      random ?? new SeededRandom(DEFAULT_SEED),
      this.fourTileProbability,
    );
  }

  public createRules(
    random?: IRandom,
    pieceSource?: IPieceSource<MergeTile>,
  ): IGameRules<MergeTile, MergeMove<HexDirection>, MergeState<HexCoord, HexDirection>> {
    const resolvedRandom = random ?? new SeededRandom(DEFAULT_SEED);
    return new HexaMergeRules<HexCoord, HexDirection>({
      geometry: this.slideGeometry,
      pieceSource: pieceSource ?? this.createPieceSource(resolvedRandom),
      random: resolvedRandom,
      config: this.rulesConfig,
    });
  }

  public createScoringPolicy(): IScoringPolicy<MergeState<HexCoord, HexDirection>> {
    return new HexaMergeScoringPolicy<HexCoord, HexDirection>();
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.singleMove();
  }

  public createProgressModel(): IProgressModel<MergeState<HexCoord, HexDirection>> {
    return new EndlessScoreProgressModel<MergeState<HexCoord, HexDirection>>();
  }

  public createInitialState(
    random: IRandom,
    pieceSource: IPieceSource<MergeTile>,
  ): MergeState<HexCoord, HexDirection> {
    let board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(
      this.geometryFactory,
    )
      .withRegularShape(this.boardRadius)
      .build();

    let highestTile = 0;
    for (let i = 0; i < this.initialTileCount; i += 1) {
      const emptyCoords = board.getEmptyCoords();
      if (emptyCoords.length === 0 || !pieceSource.hasNext()) {
        break;
      }
      const coord = emptyCoords[random.nextIndex(emptyCoords.length)];
      const tile = pieceSource.next();
      board = board.setCell(coord, tile);
      if (tile.value > highestTile) {
        highestTile = tile.value;
      }
    }

    return Object.freeze({
      board,
      score: 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      highestTile,
      unlockedMilestones: Object.freeze([]),
      lastTurnMergeScore: 0,
      mergeChainCount: 0,
      lastMovements: Object.freeze([]),
      lastMergedKeys: Object.freeze([]),
      lastSpawnedKey: null,
      lastMilestoneReached: null,
    });
  }
}

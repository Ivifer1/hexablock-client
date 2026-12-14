import { BoardBuilder } from '../../board/board-builder';
import { UndoLimit } from '../../engine/undo-limit';
import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { SeededRandom } from '../../random/seeded-random';
import { GameStatus } from '../../rules/game-status';
import { LevelCompletionProgressModel } from '../../rules/level-completion-progress.model';
import type { IGameRules } from '../../rules/igame-rules';
import type { IGameVariantFactory } from '../../rules/igame-variant-factory';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { IScoringPolicy } from '../../rules/iscoring-policy';
import type { IBoardShape } from '../../topology/board-shape';
import {
  CompositeBoardShapeModifier,
  type IBoardShapeModifier,
} from '../../topology/board-shape-modifier';
import { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { HexGeometryFactory } from '../../topology/hex-geometry-factory';
import type { ITopology } from '../../topology/itopology';
import { ColorStack } from './color-stack';
import { findHexaSortLevel } from './hexa-sort-levels';
import { HexaSortPieceSource } from './hexa-sort-piece-source';
import { HexaSortRules } from './hexa-sort-rules';
import {
  HexaSortScoringPolicy,
  type HexaSortScoringConfig,
} from './hexa-sort-scoring.policy';
import {
  HEXA_SORT_BOARD_RADIUS,
  HEXA_SORT_CLEAR_THRESHOLD,
  type HexaSortLevelConfig,
  type SortMove,
  type SortState,
} from './hexa-sort-types';

export interface HexaSortVariantFactoryConfig {
  readonly level?: HexaSortLevelConfig;
  readonly boardRadius?: number;
  readonly shapeModifiers?: readonly IBoardShapeModifier<HexCoord>[];
  readonly scoringConfig?: HexaSortScoringConfig;
}

/**
 * HexaSortVariantFactory (GoF Abstract Factory implementing IGameVariantFactory)
 *
 * Assembles the coherent family of Hexa Sort domain strategies:
 * - Radius-2 regular hexagonal board (19 cells) via HexGeometryFactory.
 * - HexaSortRules with deterministic CascadeResolverService.
 * - HexaSortPieceSource supplying one seeded ColorStack at a time.
 * - UndoLimit.singleMove() enabling single-move undo (GoF Memento) for Hexa Sort.
 * - LevelCompletionProgressModel tracking level completion without stars.
 */
export class HexaSortVariantFactory
  implements
    IGameVariantFactory<
      ColorStack,
      SortMove<HexCoord>,
      SortState<HexCoord, HexDirection>,
      ColorStack,
      HexCoord,
      HexDirection
    >
{
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly level: HexaSortLevelConfig;
  private readonly boardRadius: number;
  private readonly shapeModifiers: readonly IBoardShapeModifier<HexCoord>[];
  private readonly scoringConfig?: HexaSortScoringConfig;

  public constructor(config: HexaSortVariantFactoryConfig = {}) {
    this.level = config.level ?? findHexaSortLevel(1);
    this.boardRadius = config.boardRadius ?? HEXA_SORT_BOARD_RADIUS;
    this.shapeModifiers = Object.freeze([
      ...(this.level.shapeModifiers ?? []),
      ...(config.shapeModifiers ?? []),
    ]);
    this.scoringConfig = config.scoringConfig;
  }

  public createBoardShape(): IBoardShape<HexCoord> {
    const baseShape =
      this.level.boardCells && this.level.boardCells.length > 0
        ? this.geometryFactory.createCustomShape(
            this.level.boardCells.map((cell) => new HexCoord(cell.q, cell.r)),
          )
        : this.geometryFactory.createRegularShape(this.boardRadius);
    if (this.shapeModifiers.length === 0) {
      return baseShape;
    }
    return new CompositeBoardShapeModifier<HexCoord>(this.shapeModifiers).apply(baseShape);
  }

  public createTopology(): ITopology<HexCoord, HexDirection> {
    return this.geometryFactory.createTopology();
  }

  public createPieceSource(random?: IRandom): IPieceSource<ColorStack> {
    return new HexaSortPieceSource(this.level, random ?? new SeededRandom(this.level.seed));
  }

  public createRules(
    random?: IRandom,
    pieceSource?: IPieceSource<ColorStack>,
  ): IGameRules<ColorStack, SortMove<HexCoord>, SortState<HexCoord, HexDirection>> {
    return new HexaSortRules<HexCoord, HexDirection>({
      pieceSource: pieceSource ?? this.createPieceSource(random),
      clearThreshold: this.level.clearThreshold,
    });
  }

  public createScoringPolicy(): IScoringPolicy<SortState<HexCoord, HexDirection>> {
    return new HexaSortScoringPolicy<HexCoord, HexDirection>(this.scoringConfig);
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.singleMove();
  }

  public createProgressModel(): IProgressModel<SortState<HexCoord, HexDirection>> {
    return new LevelCompletionProgressModel<SortState<HexCoord, HexDirection>>({
      isGoalCompleted: (state) =>
        state.status === GameStatus.WON || state.goalsCompleted >= state.goalTarget,
    });
  }

  public createInitialState(
    pieceSource: IPieceSource<ColorStack>,
  ): SortState<HexCoord, HexDirection> {
    let board = BoardBuilder.fromFactory<ColorStack, HexCoord, HexDirection>(this.geometryFactory)
      .withShape(this.createBoardShape())
      .build();

    if (this.level.initialStacks && this.level.initialStacks.length > 0) {
      const entries: [HexCoord, ColorStack][] = [];
      for (const preset of this.level.initialStacks) {
        const coord = new HexCoord(preset.q, preset.r);
        if (board.hasCell(coord) && preset.tiles.length > 0) {
          entries.push([coord, ColorStack.of(preset.tiles)]);
        }
      }
      if (entries.length > 0) {
        board = board.setCells(entries);
      }
    }

    return Object.freeze({
      board,
      currentStack: pieceSource.next(),
      goalsCompleted: 0,
      goalTarget: this.level.clearedStacks,
      clearThreshold: this.level.clearThreshold ?? HEXA_SORT_CLEAR_THRESHOLD,
      levelNumber: this.level.levelNumber,
      score: 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      lastPlacedCoord: null,
      lastCascadeDepth: 0,
      lastTilesTransferred: 0,
      lastStacksCleared: 0,
      totalStacksCleared: 0,
      clearedStackCoords: Object.freeze([]),
    });
  }
}

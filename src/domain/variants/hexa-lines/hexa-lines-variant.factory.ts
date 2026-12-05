import { BoardBuilder } from '../../board/board-builder';
import { UndoLimit } from '../../engine/undo-limit';
import { takeBatch, type IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { SeededRandom } from '../../random/seeded-random';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { IGameVariantFactory } from '../../rules/igame-variant-factory';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { IScoringPolicy } from '../../rules/iscoring-policy';
import type { IBoardShape } from '../../topology/board-shape';
import {
  CompositeBoardShapeModifier,
  type IBoardShapeModifier,
} from '../../topology/board-shape-modifier';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { HexGeometryFactory } from '../../topology/hex-geometry-factory';
import type { ITopology } from '../../topology/itopology';
import { HexLinesGeometryStrategy } from './hex-lines-geometry.strategy';
import { HexLinesPieceCatalogFactory } from './hexa-lines-piece-catalog';
import { LinesProgressModel } from './hexa-lines-progress.model';
import { LinesRules } from './hexa-lines-rules';
import { LinesScoringPolicy, type LinesScoringConfig } from './hexa-lines-scoring.policy';
import {
  DEFAULT_TRAY_SIZE,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from './hexa-lines-types';
import type { IPieceCatalogFactory } from './ipiece-catalog-factory';
import {
  QuotaLinesPieceSource,
  type QuotaLinesPieceSourceConfig,
} from './quota-lines-piece-source';

export const HEXA_LINES_BOARD_RADIUS = 4;
const DEFAULT_SEED = 1;

export interface HexaLinesVariantFactoryConfig {
  readonly boardRadius?: number;
  readonly shapeModifiers?: readonly IBoardShapeModifier<HexCoord>[];
  readonly catalog?: readonly LinesPiece<HexCoord>[];
  readonly pieceCatalogFactory?: IPieceCatalogFactory<HexCoord>;
  readonly quotaConfig?: QuotaLinesPieceSourceConfig;
  readonly scoringConfig?: LinesScoringConfig;
}

/**
 * HexaLinesVariantFactory (GoF Abstract Factory implementing IGameVariantFactory)
 *
 * Assembles the hexagonal family of components for Hexa Lines:
 * - Radius-4 regular hexagonal board (61 cells) via HexGeometryFactory.
 * - HexLinesGeometryStrategy plugged into geometry-agnostic LinesRules.
 * - RandomPieceSource over the 12 poly-hex piece catalog.
 * - UndoLimit.disabled() and endless LinesProgressModel.
 */
export class HexaLinesVariantFactory
  implements
    IGameVariantFactory<
      HexaLinesColor,
      LinesMove<HexCoord>,
      LinesState<HexCoord, HexDirection>,
      LinesPiece<HexCoord>,
      HexCoord,
      HexDirection
    >
{
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly linesGeometry = new HexLinesGeometryStrategy();
  private readonly boardRadius: number;
  private readonly shapeModifiers: readonly IBoardShapeModifier<HexCoord>[];
  private readonly catalog: readonly LinesPiece<HexCoord>[];
  private readonly quotaConfig?: QuotaLinesPieceSourceConfig;
  private readonly scoringConfig?: LinesScoringConfig;

  public constructor(config: HexaLinesVariantFactoryConfig = {}) {
    this.boardRadius = config.boardRadius ?? HEXA_LINES_BOARD_RADIUS;
    this.shapeModifiers = Object.freeze([...(config.shapeModifiers ?? [])]);
    const catalogFactory = config.pieceCatalogFactory ?? new HexLinesPieceCatalogFactory();
    this.catalog = config.catalog ?? catalogFactory.createCatalog();
    this.quotaConfig = config.quotaConfig;
    this.scoringConfig = config.scoringConfig;
  }

  public createBoardShape(): IBoardShape<HexCoord> {
    const baseShape = this.geometryFactory.createRegularShape(this.boardRadius);
    if (this.shapeModifiers.length === 0) {
      return baseShape;
    }
    return new CompositeBoardShapeModifier<HexCoord>(this.shapeModifiers).apply(baseShape);
  }

  public createTopology(): ITopology<HexCoord, HexDirection> {
    return this.geometryFactory.createTopology();
  }

  public createPieceSource(random?: IRandom): IPieceSource<LinesPiece<HexCoord>> {
    return new QuotaLinesPieceSource(
      this.catalog,
      random ?? new SeededRandom(DEFAULT_SEED),
      this.quotaConfig,
    );
  }

  public createRules(
    random?: IRandom,
    pieceSource?: IPieceSource<LinesPiece<HexCoord>>,
  ): IGameRules<HexaLinesColor, LinesMove<HexCoord>, LinesState<HexCoord, HexDirection>> {
    return new LinesRules<HexCoord, HexDirection>({
      geometry: this.linesGeometry,
      pieceSource: pieceSource ?? this.createPieceSource(random),
    });
  }

  public createScoringPolicy(): IScoringPolicy<LinesState<HexCoord, HexDirection>> {
    return new LinesScoringPolicy<HexCoord, HexDirection>(this.scoringConfig);
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.disabled();
  }

  public createProgressModel(): IProgressModel<LinesState<HexCoord, HexDirection>> {
    return new LinesProgressModel<HexCoord, HexDirection>();
  }

  public createInitialState(
    pieceSource: IPieceSource<LinesPiece<HexCoord>>,
  ): LinesState<HexCoord, HexDirection> {
    const builder = BoardBuilder.fromFactory<HexaLinesColor, HexCoord, HexDirection>(
      this.geometryFactory,
    ).withRegularShape(this.boardRadius);
    if (this.shapeModifiers.length > 0) {
      builder.withShapeModifiers(this.shapeModifiers);
    }
    const board = builder.build();

    return Object.freeze({
      board,
      tray: takeBatch(pieceSource, DEFAULT_TRAY_SIZE),
      score: 0,
      moveCount: 0,
      streak: 0,
      lastPlacedCellCount: 0,
      status: GameStatus.PLAYING,
    });
  }
}

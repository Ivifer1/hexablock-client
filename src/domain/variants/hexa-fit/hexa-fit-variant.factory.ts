import { BoardBuilder } from '../../board/board-builder';
import { UndoLimit } from '../../engine/undo-limit';
import type { IPieceSource } from '../../pieces/ipiece-source';
import { PredefinedPieceSource } from '../../pieces/predefined-piece-source';
import type { IRandom } from '../../random/irandom';
import { GameStatus } from '../../rules/game-status';
import { LevelCompletionProgressModel } from '../../rules/level-completion-progress.model';
import type { IGameRules } from '../../rules/igame-rules';
import type { IGameVariantFactory } from '../../rules/igame-variant-factory';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { IScoringPolicy } from '../../rules/iscoring-policy';
import type { IBoardShape } from '../../topology/board-shape';
import { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { HexGeometryFactory } from '../../topology/hex-geometry-factory';
import type { ITopology } from '../../topology/itopology';
import { findHexaFitLevel } from './hexa-fit-levels';
import { HexaFitRules } from './hexa-fit-rules';
import {
  evaluateFitStars,
  HexaFitScoringPolicy,
  type HexaFitScoringConfig,
} from './hexa-fit-scoring.policy';
import type {
  FitCell,
  FitMove,
  FitPiece,
  FitState,
  HexaFitLevelConfig,
} from './hexa-fit-types';

export interface HexaFitVariantFactoryConfig {
  readonly level?: HexaFitLevelConfig;
  readonly scoringConfig?: HexaFitScoringConfig;
  readonly getElapsedSeconds?: () => number;
}

/**
 * HexaFitVariantFactory (GoF Abstract Factory implementing IGameVariantFactory)
 *
 * Produces the coherent family of Hexa Fit domain strategies:
 * - Arbitrary connected closed figure via BoardBuilder + HexGeometryFactory.createCustomShape.
 * - HexTopology providing 60° rotations and neighbor checks.
 * - HexaFitRules validating placements through PiecePlacementValidationService.
 * - PredefinedPieceSource<FitPiece> supplying the fixed level piece set (FR-008).
 * - UndoLimit.unlimited() activating the generic engine's GoF Memento history (FR-011).
 * - HexaFitScoringPolicy and LevelCompletionProgressModel computing 1..3 stars (FR-012).
 */
export class HexaFitVariantFactory
  implements
    IGameVariantFactory<
      FitCell,
      FitMove<HexCoord>,
      FitState<HexCoord, HexDirection>,
      FitPiece<HexCoord>,
      HexCoord,
      HexDirection
    >
{
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly level: HexaFitLevelConfig;
  private readonly scoringConfig?: HexaFitScoringConfig;
  private readonly getElapsedSeconds?: () => number;

  public constructor(config: HexaFitVariantFactoryConfig = {}) {
    this.level = config.level ?? findHexaFitLevel(1);
    this.scoringConfig = config.scoringConfig;
    this.getElapsedSeconds = config.getElapsedSeconds;
  }

  public createBoardShape(): IBoardShape<HexCoord> {
    const coords = this.level.boardCells.map((cell) => new HexCoord(cell.q, cell.r));
    return this.geometryFactory.createCustomShape(coords);
  }

  public createTopology(): ITopology<HexCoord, HexDirection> {
    return this.geometryFactory.createTopology();
  }

  public createPieceSource(_random?: IRandom): IPieceSource<FitPiece<HexCoord>> {
    const pieces: FitPiece<HexCoord>[] = this.level.pieces.map((spec) =>
      Object.freeze({
        id: spec.id,
        color: spec.color,
        baseCoords: Object.freeze(spec.cells.map((cell) => new HexCoord(cell.q, cell.r))),
        rotationSteps: 0,
      }),
    );
    return new PredefinedPieceSource<FitPiece<HexCoord>>(pieces);
  }

  public createRules(
    _random?: IRandom,
  ): IGameRules<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>> {
    return new HexaFitRules({
      topology: this.createTopology(),
      getElapsedSeconds: this.getElapsedSeconds,
    });
  }

  public createScoringPolicy(): IScoringPolicy<FitState<HexCoord, HexDirection>> {
    return new HexaFitScoringPolicy<HexCoord, HexDirection>(this.scoringConfig);
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.unlimited();
  }

  public createProgressModel(): IProgressModel<FitState<HexCoord, HexDirection>> {
    return new LevelCompletionProgressModel<FitState<HexCoord, HexDirection>>({
      calculateStars: (state) =>
        evaluateFitStars(state.starThresholds, state.moveCount, state.elapsedSeconds),
    });
  }

  public createInitialState(): FitState<HexCoord, HexDirection> {
    const coords = this.level.boardCells.map((cell) => new HexCoord(cell.q, cell.r));
    const board = BoardBuilder.fromFactory<FitCell, HexCoord, HexDirection>(this.geometryFactory)
      .withCustomShape(coords)
      .build();

    const pieceSource = this.createPieceSource();
    const trayPieces: FitPiece<HexCoord>[] = [];
    while (pieceSource.hasNext()) {
      trayPieces.push(pieceSource.next());
    }

    return Object.freeze({
      board,
      score: 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      levelNumber: this.level.levelNumber,
      levelId: this.level.id,
      trayPieces: Object.freeze(trayPieces),
      placedPieces: Object.freeze([]),
      starThresholds: this.level.stars,
      elapsedSeconds: 0,
      telemetry: Object.freeze({
        lastAction: 'none' as const,
        lastPieceId: null,
        lastPieceSize: 0,
        adjacentContacts: 0,
        previousCoverageRatio: 0,
        currentCoverageRatio: 0,
      }),
    });
  }
}

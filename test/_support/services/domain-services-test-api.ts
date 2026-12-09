import { BoardBuilder, HexBoardBuilder } from '../../../src/domain/board';
import { GameStatus } from '../../../src/domain/rules/game-status';
import {
  PiecePlacementValidationService,
  TurnExecutionResult,
  TurnExecutionService,
} from '../../../src/domain/services';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import { HexDirection } from '../../../src/domain/topology/hex-direction';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
} from '../board/fake-triangle-geometry';
import { GameStateMother } from '../engine/game-state-mother';
import { createFakeCell, FakeCell } from '../fake-cell';
import { FakeGameRules } from '../fake-game-rules';
import type { FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';

/**
 * DomainServicesTestAPI (Layer 2 Testing API)
 *
 * Encapsulates TurnExecutionService and PiecePlacementValidationService so
 * Layer 1 clean tests remain decoupled from src/** construction details.
 */
export class DomainServicesTestAPI {
  private readonly turnService = new TurnExecutionService<
    FakeCell,
    FakeMove,
    FakeGameState
  >(new FakeGameRules(), new FakeScoringPolicy());
  private readonly hexPlacementValidator = new PiecePlacementValidationService<
    FakeCell,
    HexCoord,
    HexDirection
  >();
  private readonly trianglePlacementValidator = new PiecePlacementValidationService<
    FakeCell,
    FakeTriangleCoord,
    FakeTriangleDirection
  >();

  private lastTurnResult?: TurnExecutionResult<FakeGameState>;
  private lastPlacementValid?: boolean;

  private constructor() {}

  public static create(): DomainServicesTestAPI {
    return new DomainServicesTestAPI();
  }

  public static statuses() {
    return GameStatus;
  }

  public whenExecutingComboWinningTurn(): this {
    const beforeState = GameStateMother.arenaReadyForCombo(60);
    const move = GameStateMother.moveAt(0, 1, 'combo-tile', 10);
    this.lastTurnResult = this.turnService.execute(beforeState, move);
    return this;
  }

  public whenValidatingHexPlacement(
    coords: readonly [number, number][],
    occupiedCoords: readonly [number, number][] = [],
  ): this {
    const builder = HexBoardBuilder.create<FakeCell>().withRegularHexagon(2);
    for (const [q, r] of occupiedCoords) {
      builder.withCell(new HexCoord(q, r), createFakeCell('occ', 1));
    }
    const board = builder.build();
    const targets = coords.map(([q, r]) => new HexCoord(q, r));
    this.lastPlacementValid = this.hexPlacementValidator.execute(board, targets);
    return this;
  }

  public whenValidatingTrianglePlacement(
    coords: readonly [number, number][],
    occupiedCoords: readonly [number, number][] = [],
  ): this {
    const builder = BoardBuilder.fromFactory<
      FakeCell,
      FakeTriangleCoord,
      FakeTriangleDirection
    >(new FakeTriangleGeometryFactory()).withRegularShape(2);
    for (const [col, row] of occupiedCoords) {
      builder.withCell(new FakeTriangleCoord(col, row), createFakeCell('occ', 1));
    }
    const board = builder.build();
    const targets = coords.map(([col, row]) => new FakeTriangleCoord(col, row));
    this.lastPlacementValid = this.trianglePlacementValidator.execute(board, targets);
    return this;
  }

  public get turnFinalScore(): number | undefined {
    return this.lastTurnResult?.finalState.score;
  }

  public get turnFinalStatus(): GameStatus | undefined {
    return this.lastTurnResult?.finalState.status;
  }

  public get turnEventTypes(): readonly string[] {
    return (this.lastTurnResult?.events ?? []).map((e) => e.type);
  }

  public get turnPointsEarned(): number | undefined {
    return this.lastTurnResult?.scoreResult.pointsEarned;
  }

  public get isPlacementValid(): boolean | undefined {
    return this.lastPlacementValid;
  }
}

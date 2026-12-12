import { BoardBuilderStoryAPI } from '../../support/board/board-builder-story-api';
import { expect } from '@jest/globals';
import { BoardBuilder } from '../../../src/domain/board/board-builder';
import { GameEngine } from '../../../src/domain/engine/game-engine';
import type { BaseGameState } from '../../../src/domain/rules/game-state';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { IGameRules } from '../../../src/domain/rules/igame-rules';
import type { IScoringPolicy } from '../../../src/domain/rules/iscoring-policy';
import { FakeTriangleCoord, FakeTriangleDirection, FakeTriangleGeometryFactory } from '../../_support/board/fake-triangle-geometry';
import { GenericBoardBuilderTestAPI } from '../../_support/board/generic-board-builder-test-api';

describe('Board and engine technical contracts', () => {
  it('should_merge_compatible_tiles_and_return_undefined_for_incompatible_tiles', () => {
    // Given (Arrange)
    const api = GenericBoardBuilderTestAPI.create();

    // When (Act)
    api.whenMergingTiles(4, 4);

    // Then (Assert)
    expect(api.mergedTileRank).toBe(8);
    api.whenMergingTiles(4, 8);
    expect(api.mergedTileRank).toBeUndefined();
  });

  it('should_wire_engine_and_progress_model_through_variant_factory', () => {
    // Given (Arrange)
    const api = GenericBoardBuilderTestAPI.create();

    // When (Act)
    api.whenAssemblingEngineFromAbstractFactoryAndPlayingTwoMoves();

    // Then (Assert)
    expect(api.factoryEvaluatedScore).toBe(25);
    expect(api.factoryEvaluatedGoalCompleted).toBe(true);
    expect(api.factoryEvaluatedStars).toBe(3);
    expect(api.factoryHasMoreUndoAfterSingleStep).toBe(false);
  });

  it('should_run_triangular_board_state_through_game_engine_when_extending_base_game_state', () => {
    type TriangleState = BaseGameState<number, FakeTriangleCoord, FakeTriangleDirection>;
    type TriangleMove = { readonly coord: FakeTriangleCoord; readonly value: number };
    const board = BoardBuilder.create<number, FakeTriangleCoord, FakeTriangleDirection>()
      .withGeometryFactory(new FakeTriangleGeometryFactory())
      .withRegularShape(1)
      .build();
    const rules: IGameRules<number, TriangleMove, TriangleState> = {
      isValidMove: (state, move) => state.board.hasCell(move.coord) && state.board.isEmpty(move.coord),
      applyMove: (state, move) => ({ ...state, board: state.board.setCell(move.coord, move.value), moveCount: state.moveCount + 1 }),
      resolve: (state) => ({ nextState: state, events: [] }),
      evaluateStatus: (state) => state.board.emptyCount === 0 ? GameStatus.WON : GameStatus.PLAYING,
      hasValidMoves: (state) => state.board.emptyCount > 0,
    };
    const scoring: IScoringPolicy<TriangleState> = {
      calculateTurnScore: ({ afterState }) => ({ pointsEarned: 10, newTotalScore: afterState.score + 10, multiplier: 1, breakdown: { base: 10 } }),
    };
    const engine = new GameEngine({ rules, scoring });
    engine.start({ board, score: 0, moveCount: 0, status: GameStatus.PLAYING });
    const outcome = engine.applyMove({ coord: new FakeTriangleCoord(0, 0), value: 5 });
    expect(outcome.success).toBe(true);
    expect(outcome.state.score).toBe(10);
    expect(outcome.state.board.getCell(new FakeTriangleCoord(0, 0))).toBe(5);
  });
});

// Board construction prerequisites, separate from gameplay stories.
describe('Regular geometry construction contract', () => {
  it('should_report_when_regular_geometry_has_no_factory', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api.givenMissingGeometryFactory();

    // When (Act)
    api.whenBuildingBoard();

    // Then (Assert)
    api.thenMissingGeometryFactoryIsReported();
  });
});

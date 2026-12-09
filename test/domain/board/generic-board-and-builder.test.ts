import { BoardBuilder } from '../../../src/domain/board/board-builder';
import { GameEngine } from '../../../src/domain/engine/game-engine';
import type { BaseGameState } from '../../../src/domain/rules/game-state';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { IGameRules } from '../../../src/domain/rules/igame-rules';
import type { IScoringPolicy } from '../../../src/domain/rules/iscoring-policy';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
} from '../../_support/board/fake-triangle-geometry';
import { GenericBoardBuilderTestAPI } from '../../_support/board/generic-board-builder-test-api';

describe('Generic Board, BoardBuilder & Remaining Engine Contracts (C-001, C-003, C-006)', () => {
  describe('Geometry-Agnostic Board & BoardBuilder (Non-Hexagonal Proof)', () => {
    it('should_build_and_query_a_triangular_board_without_duplicating_board_logic', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingTriangleBoardWithPreloadedCells();

      // Then (Assert)
      expect(api.triangleCellCount).toBe(4);
      expect(api.triangleOccupiedCount).toBe(2);
      expect(api.triangleEmptyCount).toBe(2);
      expect(api.triangleValueAt(0, 0)).toBe(10);
      expect(api.triangleValueAt(2, 0)).toBe(30);
      expect(api.triangleValueAt(1, 0)).toBeUndefined();
      expect(api.triangleLineLength).toBe(3);
    });

    it('should_reject_building_a_board_when_shape_or_topology_is_missing', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenBuildingBoardWithoutShape().errorMessage).toMatch(/requires a board shape/i);
      expect(api.whenBuildingBoardWithoutTopology().errorMessage).toMatch(/requires a topology/i);
    });
  });

  describe('HexBoardBuilder Specialization', () => {
    it('should_build_immutable_hex_board_step_by_step_with_default_hex_topology', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingHexBoardWithHexBuilder();

      // Then (Assert)
      expect(api.hexBoardCellCount).toBe(19);
      expect(api.hexBoardOccupiedCount).toBe(2);
      expect(api.hexValueAt(0, 0)).toBe(42);
      expect(api.hexValueAt(1, 0)).toBe(8);
    });

    it('should_reject_out_of_bounds_cells_when_building_hex_board', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingHexBoardWithOutOfBoundsCell();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/outside the board shape/i);
    });
  });

  describe('IGridGeometryFactory Integration with BoardBuilder', () => {
    it('should_build_regular_triangular_board_from_triangle_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) — radius 2 triangle has 1 + 2 + 3 = 6 cells
      api.whenBuildingRegularTriangleBoardViaFactory(2);

      // Then (Assert)
      expect(api.triangleCellCount).toBe(6);
      expect(api.triangleOccupiedCount).toBe(1);
      expect(api.triangleValueAt(0, 0)).toBe(99);
    });

    it('should_build_regular_hexagonal_board_from_hex_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) — radius 2 hexagon has 19 cells
      api.whenBuildingRegularHexBoardViaFactory(2);

      // Then (Assert)
      expect(api.hexBoardCellCount).toBe(19);
      expect(api.hexBoardOccupiedCount).toBe(1);
      expect(api.hexValueAt(0, 0)).toBe(7);
    });

    it('should_throw_domain_error_when_requesting_regular_shape_without_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenCallingWithRegularShapeWithoutGeometryFactory();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/requires an IGridGeometryFactory/i);
    });
  });

  describe('Bounded Generic IMergeable & Abstract Factory (C-003, C-006)', () => {
    it('should_merge_compatible_tiles_and_return_undefined_for_incompatible_tiles', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenMergingTiles(4, 4).mergedTileRank).toBe(8);
      expect(api.whenMergingTiles(4, 8).mergedTileRank).toBeUndefined();
    });

    it('should_wire_generic_engine_and_progress_model_from_abstract_factory_without_variant_conditionals', () => {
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
      // Given (Arrange)
      type TriState = BaseGameState<number, FakeTriangleCoord, FakeTriangleDirection>;
      type TriMove = { readonly coord: FakeTriangleCoord; readonly value: number };

      const board = BoardBuilder.create<number, FakeTriangleCoord, FakeTriangleDirection>()
        .withGeometryFactory(new FakeTriangleGeometryFactory())
        .withRegularShape(1)
        .build();

      const rules: IGameRules<number, TriMove, TriState> = {
        isValidMove: (state, move) =>
          state.board.hasCell(move.coord) && state.board.isEmpty(move.coord),
        applyMove: (state, move) => ({
          ...state,
          board: state.board.setCell(move.coord, move.value),
          moveCount: state.moveCount + 1,
        }),
        resolve: (state) => ({ nextState: state, events: [] }),
        evaluateStatus: (state) =>
          state.board.emptyCount === 0 ? GameStatus.WON : GameStatus.PLAYING,
        hasValidMoves: (state) => state.board.emptyCount > 0,
      };
      const scoring: IScoringPolicy<TriState> = {
        calculateTurnScore: ({ afterState }) => ({
          pointsEarned: 10,
          newTotalScore: afterState.score + 10,
          multiplier: 1,
          breakdown: { base: 10 },
        }),
      };

      const engine = new GameEngine({ rules, scoring });
      engine.start({
        board,
        score: 0,
        moveCount: 0,
        status: GameStatus.PLAYING,
      });

      // When (Act)
      const outcome = engine.applyMove({
        coord: new FakeTriangleCoord(0, 0),
        value: 5,
      });

      // Then (Assert)
      expect(outcome.success).toBe(true);
      expect(outcome.state.score).toBe(10);
      expect(outcome.state.board.getCell(new FakeTriangleCoord(0, 0))).toBe(5);
    });
  });

  describe('BoardCell GoF State (EmptyCellState <-> OccupiedCellState) & IBoard', () => {
    it('should_transition_cell_immutably_between_empty_and_occupied_states_through_iboard', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenTransitioningBoardCellThroughEmptyAndOccupiedStates();

      // Then (Assert)
      expect(api.wasCellEmptyBeforePlace).toBe(true);
      expect(api.wasClearingEmptyCellNoOp).toBe(true);
      expect(api.wasCellOccupiedAfterPlace).toBe(true);
      expect(api.placedCellValue).toBe(77);
      expect(api.wasCellEmptyAfterClear).toBe(true);
      expect(api.wasBoardCellOccupiedThroughIBoard).toBe(true);
    });
  });
});

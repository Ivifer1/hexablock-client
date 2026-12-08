import { GameStatus } from '../../../../src/domain/rules/game-status';
import { FIT_EVENT_TYPES } from '../../../../src/domain/variants/hexa-fit';
import { FitLevelMother, FitTestAPI } from '../../../_support/variants/fit-test-api';

describe('Hexa Fit domain rules and generic engine integration (UC-001..UC-004)', () => {
  it('should_reject_placement_when_piece_overlaps_occupied_cell_or_exits_figure', () => {
    // Given (Arrange)
    const api = new FitTestAPI().givenLevel(FitLevelMother.simpleSevenCellHoneycomb());

    // When (Act) — out of bounds placement
    api.whenPieceIsPlaced('p1', 2, 0);

    // Then (Assert)
    expect(api.outcome?.success).toBe(false);
    expect(api.state.moveCount).toBe(0);

    // When (Act) — valid placement followed by overlapping placement
    api.whenPieceIsPlaced('p1', 0, 0, 0);
    expect(api.outcome?.success).toBe(true);
    api.whenPieceIsPlaced('p2', 0, 0, 0);

    // Then (Assert)
    expect(api.outcome?.success).toBe(false);
    expect(api.state.placedPieces).toHaveLength(1);
    expect(api.state.trayPieces).toHaveLength(2);
  });

  it('should_place_piece_with_60_degree_rotation_using_topology_when_target_cells_are_empty', () => {
    // Given (Arrange)
    const api = new FitTestAPI().givenLevel(FitLevelMother.simpleSevenCellHoneycomb());

    // When (Act) — rotate p2 in tray by 60° clockwise, then place it
    api.whenPieceIsRotatedInTray('p2', 1);

    // Then (Assert) — rotating in tray increments moveCount and updates piece rotationSteps
    expect(api.outcome?.success).toBe(true);
    expect(api.state.moveCount).toBe(1);
    expect(api.getPieceInTray('p2')?.rotationSteps).toBe(1);
    expect(api.outcome?.events.some((e) => e.type === FIT_EVENT_TYPES.PIECE_ROTATED)).toBe(true);

    // When (Act) — place rotated p2 at (0, -1): rotated (1,0) by 1 step is (1,-1), so cells (0,-1) & (1,-2) -> out of bounds;
    // at (-1, 1): rotated (1,0) by 1 step is (1,-1), so cells (-1,1) & (0,0) -> valid inside figure!
    api.whenPieceIsPlaced('p2', -1, 1);

    // Then (Assert)
    expect(api.outcome?.success).toBe(true);
    expect(api.state.moveCount).toBe(2);
    expect(api.state.placedPieces).toHaveLength(1);
    expect(api.outcome?.events.some((e) => e.type === FIT_EVENT_TYPES.PIECE_PLACED)).toBe(true);
  });

  it('should_remove_placed_piece_and_return_it_to_tray_when_remove_move_is_applied', () => {
    // Given (Arrange)
    const api = new FitTestAPI()
      .givenLevel(FitLevelMother.simpleSevenCellHoneycomb())
      .whenPieceIsPlaced('p1', 0, 0, 0);

    // When (Act)
    api.whenPlacedPieceIsRemoved('p1');

    // Then (Assert)
    expect(api.outcome?.success).toBe(true);
    expect(api.state.placedPieces).toHaveLength(0);
    expect(api.state.trayPieces).toHaveLength(3);
    expect(api.state.board.occupiedCount).toBe(0);
    expect(api.state.moveCount).toBe(2);
    expect(api.outcome?.events.some((e) => e.type === FIT_EVENT_TYPES.PIECE_REMOVED)).toBe(true);
  });

  it('should_transition_to_won_and_never_lost_when_figure_is_completely_covered', () => {
    // Given (Arrange)
    const api = new FitTestAPI()
      .givenLevel(FitLevelMother.simpleSevenCellHoneycomb())
      .givenElapsedSeconds(18);

    // When (Act) — cover all 7 cells:
    // p1 at (0,0) rot 0 -> (0,0),(1,0),(0,1)
    // p2 at (0,-1) rot 0 -> (0,-1),(1,-1)
    // p3 at (-1,0) rot 0 -> (-1,0),(-1,1)
    api.whenPieceIsPlaced('p1', 0, 0, 0);
    expect(api.state.status).toBe(GameStatus.PLAYING);
    api.whenPieceIsPlaced('p2', 0, -1, 0);
    expect(api.state.status).toBe(GameStatus.PLAYING);
    api.whenPieceIsPlaced('p3', -1, 0, 0);

    // Then (Assert)
    expect(api.outcome?.success).toBe(true);
    expect(api.state.status).toBe(GameStatus.WON);
    expect(api.state.board.occupiedCount).toBe(7);
    expect(api.state.trayPieces).toHaveLength(0);
    expect(api.outcome?.events.some((e) => e.type === FIT_EVENT_TYPES.FIGURE_COMPLETED)).toBe(true);
    expect(api.progressModel.isGoalCompleted(api.state)).toBe(true);
    expect(api.progressModel.calculateStars(api.state)).toBe(3);
  });

  it('should_award_two_or_one_star_when_moves_or_seconds_exceed_higher_thresholds', () => {
    // Given (Arrange) — 2-star finish (elapsed 45s > 30s 3-star limit, <= 90s 2-star limit)
    const twoStarApi = new FitTestAPI()
      .givenLevel(FitLevelMother.simpleSevenCellHoneycomb())
      .givenElapsedSeconds(45);

    // When (Act)
    twoStarApi
      .whenPieceIsPlaced('p1', 0, 0, 0)
      .whenPieceIsPlaced('p2', 0, -1, 0)
      .whenPieceIsPlaced('p3', -1, 0, 0);

    // Then (Assert)
    expect(twoStarApi.state.status).toBe(GameStatus.WON);
    expect(twoStarApi.progressModel.calculateStars(twoStarApi.state)).toBe(2);

    // Given (Arrange) — 1-star finish (elapsed 150s > 90s 2-star limit)
    const oneStarApi = new FitTestAPI()
      .givenLevel(FitLevelMother.simpleSevenCellHoneycomb())
      .givenElapsedSeconds(150);

    // When (Act)
    oneStarApi
      .whenPieceIsPlaced('p1', 0, 0, 0)
      .whenPieceIsPlaced('p2', 0, -1, 0)
      .whenPieceIsPlaced('p3', -1, 0, 0);

    // Then (Assert)
    expect(oneStarApi.state.status).toBe(GameStatus.WON);
    expect(oneStarApi.progressModel.calculateStars(oneStarApi.state)).toBe(1);
  });

  it('should_restore_previous_board_and_tray_state_across_unlimited_undo_and_redo', () => {
    // Given (Arrange)
    const api = new FitTestAPI().givenLevel(FitLevelMother.simpleSevenCellHoneycomb());

    // When (Act) — 4 moves (rotate, place, place, remove) then undo all 4 and redo 2
    api
      .whenPieceIsRotatedInTray('p2', 1)
      .whenPieceIsPlaced('p1', 0, 0, 0)
      .whenPieceIsPlaced('p3', -1, 0, 0)
      .whenPlacedPieceIsRemoved('p1');

    expect(api.state.moveCount).toBe(4);
    expect(api.canUndo).toBe(true);

    api.whenUndoIsExecuted().whenUndoIsExecuted().whenUndoIsExecuted().whenUndoIsExecuted();

    // Then (Assert)
    expect(api.state.moveCount).toBe(0);
    expect(api.state.board.occupiedCount).toBe(0);
    expect(api.state.trayPieces).toHaveLength(3);
    expect(api.getPieceInTray('p2')?.rotationSteps).toBe(0);
    expect(api.canUndo).toBe(false);
    expect(api.canRedo).toBe(true);

    // When (Act) — redo 2 moves
    api.whenRedoIsExecuted().whenRedoIsExecuted();

    // Then (Assert)
    expect(api.state.moveCount).toBe(2);
    expect(api.getPieceInTray('p2')?.rotationSteps).toBe(1);
    expect(api.state.placedPieces).toHaveLength(1);
  });

  it('should_supply_fixed_pieces_through_predefined_piece_source', () => {
    // Given (Arrange)
    const api = new FitTestAPI().givenLevel(FitLevelMother.simpleSevenCellHoneycomb());

    // When (Act)
    const source = api.pieceSource;
    const ids: string[] = [];
    while (source.hasNext()) {
      ids.push(source.next().id);
    }

    // Then (Assert)
    expect(ids).toEqual(['p1', 'p2', 'p3']);
  });

  it('should_define_fifteen_valid_connected_and_solvable_progressive_fit_levels', () => {
    // Given (Arrange)
    const levels = FitLevelMother.allOfficialLevels();

    // Then (Assert)
    expect(levels).toHaveLength(15);

    for (let i = 0; i < levels.length; i += 1) {
      const level = levels[i];
      expect(level.levelNumber).toBe(i + 1);
      expect(level.id).toBe(`fit-${String(i + 1).padStart(3, '0')}`);
      expect(FitTestAPI.isConnected(level.boardCells)).toBe(true);

      const totalPieceArea = level.pieces.reduce((sum, piece) => sum + piece.cells.length, 0);
      expect(totalPieceArea).toBe(level.boardCells.length);

      const pieceIds = new Set<string>();
      for (const piece of level.pieces) {
        expect(pieceIds.has(piece.id)).toBe(false);
        pieceIds.add(piece.id);
        expect(piece.cells.some((c) => c.q === 0 && c.r === 0)).toBe(true);
        expect(FitTestAPI.isConnected(piece.cells)).toBe(true);
      }

      // Star thresholds must be monotonic: 3-star limits <= 2-star limits
      expect(level.stars).toHaveLength(2);
      expect(level.stars[0].stars).toBe(3);
      expect(level.stars[1].stars).toBe(2);
      expect(level.stars[0].maxMoves).toBeLessThanOrEqual(level.stars[1].maxMoves);
      expect(level.stars[0].maxSeconds).toBeLessThanOrEqual(level.stars[1].maxSeconds);

      // Every official level must have a verified solution that wins the GameEngine
      expect(level.solution).toBeDefined();
      const api = new FitTestAPI().givenLevel(level).givenElapsedSeconds(1);
      for (const step of level.solution ?? []) {
        api.whenPieceIsPlaced(step.pieceId, step.anchor.q, step.anchor.r, step.rotationSteps);
        expect(api.outcome?.success).toBe(true);
      }
      expect(api.state.status).toBe(GameStatus.WON);
    }

    // Progressive difficulty check: later levels have larger figures and more pieces than early levels
    expect(levels[14].boardCells.length).toBeGreaterThan(levels[0].boardCells.length * 3);
    expect(levels[14].pieces.length).toBeGreaterThan(levels[0].pieces.length * 2);
  });
});

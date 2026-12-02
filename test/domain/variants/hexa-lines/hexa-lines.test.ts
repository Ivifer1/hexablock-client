import { HexaLinesTestAPI } from '../../../_support/variants/hexa-lines/hexa-lines-test-api';

describe('Hexa Lines variant (FR-003..FR-007, FR-024 & Geometry OCP)', () => {
  const GameStatus = HexaLinesTestAPI.statuses();

  it('should_initialize_61_cell_hex_board_3_piece_tray_and_disabled_undo_when_started', () => {
    // Given & When
    const api = HexaLinesTestAPI.create().givenStandardHexaLinesSession();

    // Then
    expect(api.hexBoardCellCount).toBe(61);
    expect(api.hexOccupiedCount).toBe(0);
    expect(api.hexTrayAvailableCount).toBe(3);
    expect(api.hexStatus).toBe(GameStatus.PLAYING);
    expect(api.hexCanUndo).toBe(false);
    expect(api.hexProgressModelIsGoalCompleted).toBe(false);
    expect(api.hexProgressModelStars).toBeUndefined();
  });

  it('should_reject_move_when_out_of_bounds_or_slot_already_used', () => {
    // Given
    const api = HexaLinesTestAPI.create().givenHexBoardOneCellFromSingleLine();

    // When: out-of-bounds placement
    api.whenPlacingHexTrayPiece(0, 99, 99);
    expect(api.lastHexSucceeded).toBe(false);

    // When: valid placement at an empty non-line cell, then reusing same tray slot
    api.whenPlacingHexTrayPiece(0, 0, 1);
    expect(api.lastHexSucceeded).toBe(true);
    expect(api.hexCanUndo).toBe(false);

    api.whenPlacingHexTrayPiece(0, 0, -1);

    // Then
    expect(api.lastHexSucceeded).toBe(false);
  });

  it('should_clear_completed_line_and_score_placement_plus_line_bonus_when_axis_is_filled', () => {
    // Given
    const api = HexaLinesTestAPI.create().givenHexBoardOneCellFromSingleLine();

    // When
    api.whenPlacingHexTrayPiece(0, 0, 0);

    // Then: 5 cells cleared on r=0 -> board empty; 10 placement + 100 line = 110
    expect(api.lastHexSucceeded).toBe(true);
    expect(api.hexOccupiedCount).toBe(0);
    expect(api.hexStreak).toBe(1);
    expect(api.lastHexMultiplier).toBe(1);
    expect(api.lastHexPointsEarned).toBe(110);
    expect(api.lastHexBreakdown).toEqual({ placement: 10, lines: 100, streak: 0 });
    expect(api.hexScore).toBe(110);
  });

  it('should_clear_multiple_intersecting_lines_simultaneously_and_apply_combo_multiplier', () => {
    // Given: both r=0 and q=0 are missing only (0, 0)
    const api = HexaLinesTestAPI.create().givenHexBoardOneCellFromDoubleCombo();

    // When
    api.whenPlacingHexTrayPiece(0, 0, 0);

    // Then: all 9 cells cleared at once; 10 placement + (2 * 100 * 2) = 410
    expect(api.lastHexSucceeded).toBe(true);
    expect(api.hexOccupiedCount).toBe(0);
    expect(api.lastHexMultiplier).toBe(2);
    expect(api.lastHexBreakdown).toEqual({ placement: 10, lines: 400, streak: 0 });
    expect(api.hexScore).toBe(410);
  });

  it('should_refill_tray_with_3_pieces_when_all_3_tray_pieces_are_placed', () => {
    // Given
    const api = HexaLinesTestAPI.create().givenHexBoardOneCellFromSingleLine();

    // When: place all 3 pieces from the tray
    api.whenPlacingHexTrayPiece(0, 0, 1);
    expect(api.hexTrayAvailableCount).toBe(2);
    api.whenPlacingHexTrayPiece(1, 0, -1);
    expect(api.hexTrayAvailableCount).toBe(1);
    api.whenPlacingHexTrayPiece(2, 1, -1);

    // Then: tray automatically refilled to 3 pieces
    expect(api.lastHexSucceeded).toBe(true);
    expect(api.hexTrayAvailableCount).toBe(3);
  });

  it('should_transition_to_LOST_when_no_remaining_tray_piece_fits_on_board', () => {
    // Given: only 2 isolated cells left; tray has [1-cell dot, 3-cell bar, null]
    const api = HexaLinesTestAPI.create().givenHexBoardAboutToLose();

    // When: place the 1-cell dot, leaving only the 3-cell bar which cannot fit
    api.whenPlacingHexTrayPiece(0, 0, 0);

    // Then
    expect(api.lastHexSucceeded).toBe(true);
    expect(api.hexStatus).toBe(GameStatus.LOST);
  });

  it('should_run_identical_lines_rules_and_scoring_on_triangle_grid_without_code_changes_ocp', () => {
    // Given: triangular board missing 1 cell on row 2
    const api = HexaLinesTestAPI.create().givenTriangleLinesBoardOneCellFromRowClear();

    // When: place 1-cell triangle piece at (2, 2)
    api.whenPlacingTriangleTrayPiece(0, 2, 2);

    // Then: entire triangular row cleared and scored identically (10 + 100 = 110)
    expect(api.lastTriSucceeded).toBe(true);
    expect(api.triOccupiedCount).toBe(0);
    expect(api.triScore).toBe(110);
  });

  it('should_build_validated_piece_catalog_via_factory_and_builder_rejecting_duplicate_cells', () => {
    const api = HexaLinesTestAPI.create();

    expect(api.buildHexCatalogSize()).toBe(15);
    expect(api.tryBuildDuplicateCellPiece()).toMatch(/duplicate cell/i);
  });
});

import { HexaMergeTestAPI } from '../../../_support/variants/hexa-merge/hexa-merge-test-api';

describe('Hexa Merge GameEngine Integration (UC-001, UC-002, UC-003, FR-023)', () => {
  const Dir = HexaMergeTestAPI.directions();
  const Status = HexaMergeTestAPI.statuses();

  it('should_initialize_radius_2_board_with_2_seeded_tiles_when_standard_session_starts', () => {
    // Given & When (Arrange & Act)
    const sessionA = HexaMergeTestAPI.create().givenStandardSession(99);
    const sessionB = HexaMergeTestAPI.create().givenStandardSession(99);

    // Then (Assert)
    expect(sessionA.boardCellCount).toBe(19);
    expect(sessionA.occupiedCount).toBe(2);
    expect(sessionA.score).toBe(0);
    expect(sessionA.status).toBe(Status.PLAYING);
    expect(sessionA.canUndo).toBe(false);
    expect(sessionA.boardSnapshot()).toEqual(sessionB.boardSnapshot());
  });

  it('should_allow_undoing_exactly_one_move_and_restore_board_score_and_rng_when_undo_is_executed', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: -1, r: 0, value: 2 },
        { q: 0, r: 0, value: 2 },
        { q: 0, r: 1, value: 4 },
      ],
      { seed: 777 },
    );
    const initialBoard = api.boardSnapshot();
    const initialRng = api.randomSnapshot;

    // When (Act): execute 2 moves, then attempt 2 undos
    api.whenSliding(Dir.EAST);
    expect(api.lastSucceeded).toBe(true);
    const afterMove1Board = api.boardSnapshot();
    const afterMove1Score = api.score;
    const afterMove1Rng = api.randomSnapshot;

    api.whenSliding(Dir.WEST);
    expect(api.lastSucceeded).toBe(true);
    expect(api.undoCount).toBe(1); // UndoLimit.singleMove() caps history at 1

    // First undo restores state after Move 1 (and RNG)
    api.whenUndoing();
    expect(api.lastSucceeded).toBe(true);
    expect(api.boardSnapshot()).toEqual(afterMove1Board);
    expect(api.score).toBe(afterMove1Score);
    expect(api.randomSnapshot).toBe(afterMove1Rng);
    expect(api.canUndo).toBe(false);

    // Second undo is rejected (cannot reach initial state beyond 1-move limit)
    api.whenUndoing();
    expect(api.lastSucceeded).toBe(false);
    expect(api.boardSnapshot()).not.toEqual(initialBoard);
    expect(api.randomSnapshot).not.toBe(initialRng);
  });

  it('should_produce_identical_spawn_after_undo_and_same_move_preventing_save_scumming', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: -1, r: 0, value: 2 },
        { q: 0, r: 0, value: 2 },
      ],
      { seed: 2026 },
    );

    // When (Act)
    api.whenSliding(Dir.EAST);
    const firstSlideBoard = api.boardSnapshot();
    const firstSpawnKey = api.lastSpawnedKey;

    api.whenUndoing();
    api.whenSliding(Dir.EAST);

    // Then (Assert): RNG restoration guarantees deterministic anti-cheat spawn
    expect(api.boardSnapshot()).toEqual(firstSlideBoard);
    expect(api.lastSpawnedKey).toBe(firstSpawnKey);
  });
});

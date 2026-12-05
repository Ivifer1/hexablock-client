import { HexaMergeTestAPI } from '../../../_support/variants/hexa-merge/hexa-merge-test-api';

describe('HexaMergeRules, Scoring & TileSource (FR-019..FR-022, FR-024, NFR-001)', () => {
  const Dir = HexaMergeTestAPI.directions();
  const Status = HexaMergeTestAPI.statuses();
  const Events = HexaMergeTestAPI.eventTypes();

  it('should_slide_correctly_along_all_six_hex_directions_when_applied_on_radius_2_board', () => {
    // Given (Arrange): a single tile at center (0, 0) can slide to the edge in every direction
    const expectedEdgeByDir = [
      { dir: Dir.EAST, q: 2, r: 0 },
      { dir: Dir.WEST, q: -2, r: 0 },
      { dir: Dir.NORTHEAST, q: 2, r: -2 },
      { dir: Dir.SOUTHWEST, q: -2, r: 2 },
      { dir: Dir.NORTHWEST, q: 0, r: -2 },
      { dir: Dir.SOUTHEAST, q: 0, r: 2 },
    ];

    for (const { dir, q, r } of expectedEdgeByDir) {
      const api = HexaMergeTestAPI.create().givenBoardWithTiles([{ q: 0, r: 0, value: 2 }], {
        nextSpawnValues: [4],
      });

      // When (Act)
      api.whenSliding(dir);

      // Then (Assert)
      expect(api.lastSucceeded).toBe(true);
      expect(api.tileValueAt(q, r)).toBe(2);
      expect(api.occupiedCount).toBe(2); // moved tile + 1 spawned tile
    }
  });

  it('should_reject_slide_without_spawning_tile_when_board_does_not_change', () => {
    // Given (Arrange): tile already at the EAST edge (2, 0)
    const api = HexaMergeTestAPI.create().givenBoardWithTiles([{ q: 2, r: 0, value: 2 }], {
      nextSpawnValues: [4],
    });
    const beforeSnapshot = api.boardSnapshot();
    const beforeRandom = api.randomSnapshot;

    // When (Act)
    api.whenSliding(Dir.EAST);

    // Then (Assert)
    expect(api.lastSucceeded).toBe(false);
    expect(api.moveCount).toBe(0);
    expect(api.boardSnapshot()).toEqual(beforeSnapshot);
    expect(api.randomSnapshot).toBe(beforeRandom);
  });

  it('should_spawn_reproducible_2_or_4_tiles_when_same_seed_is_provided', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const runA = api.sampleTileSourceValues(12345, 50);
    const runB = api.sampleTileSourceValues(12345, 50);

    // Then (Assert)
    expect(runA).toEqual(runB);
    expect(runA.every((v) => v === 2 || v === 4)).toBe(true);
    expect(runA.includes(2)).toBe(true);
    expect(runA.includes(4)).toBe(true);
  });

  it('should_sum_values_of_all_merged_tiles_when_computing_turn_score', () => {
    // Given (Arrange): row r=0 has [2, 2] and row r=1 has [4, 4] sliding EAST
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: 0, r: 0, value: 2 },
        { q: 1, r: 0, value: 2 },
        { q: -1, r: 1, value: 4 },
        { q: 0, r: 1, value: 4 },
      ],
      { nextSpawnValues: [2] },
    );

    // When (Act)
    api.whenSliding(Dir.EAST);

    // Then (Assert): 2+2=4 and 4+4=8 => 12 points
    expect(api.lastSucceeded).toBe(true);
    expect(api.tileValueAt(2, 0)).toBe(4);
    expect(api.tileValueAt(1, 1)).toBe(8);
    expect(api.lastPointsEarned).toBe(12);
    expect(api.score).toBe(12);
    expect(api.lastEventTypes).toContain(Events.TILES_MERGED);
  });

  it('should_emit_milestone_event_and_continue_playing_when_2048_is_reached_in_endless_mode', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: 0, r: 0, value: 1024 },
        { q: 1, r: 0, value: 1024 },
      ],
      { nextSpawnValues: [2] },
    );

    // When (Act)
    api.whenSliding(Dir.EAST);

    // Then (Assert): endless mode stays PLAYING and emits milestone event
    expect(api.lastSucceeded).toBe(true);
    expect(api.highestTile).toBe(2048);
    expect(api.lastMilestoneReached).toBe(2048);
    expect(api.status).toBe(Status.PLAYING);
    expect(api.lastEventTypes).toContain(Events.MILESTONE_REACHED);
    expect(api.progressSummary()).toEqual({
      score: 2048,
      isGoalCompleted: false,
      stars: undefined,
    });
  });

  it('should_transition_to_won_when_stop_on_target_is_enabled_and_target_is_reached', () => {
    // Given (Arrange): OCP config option stopOnTarget: true
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: 0, r: 0, value: 1024 },
        { q: 1, r: 0, value: 1024 },
      ],
      {
        nextSpawnValues: [2],
        rulesConfig: { stopOnTarget: true, milestoneTarget: 2048 },
      },
    );

    // When (Act)
    api.whenSliding(Dir.EAST);

    // Then (Assert)
    expect(api.lastSucceeded).toBe(true);
    expect(api.status).toBe(Status.WON);
  });

  it('should_transition_to_lost_when_board_is_full_and_no_adjacent_tiles_can_merge', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create().givenBoardOneMoveAwayFromDefeat();

    // When (Act)
    api.whenSliding(Dir.EAST);

    // Then (Assert)
    expect(api.lastSucceeded).toBe(true);
    expect(api.occupiedCount).toBe(19);
    expect(api.status).toBe(Status.LOST);
  });

  it('should_increment_merge_chain_across_consecutive_turns_reusing_the_merged_tile', () => {
    // Given (Arrange): 2, 2, 4, 8, 16 aligned on r = 0
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: -2, r: 0, value: 2 },
        { q: -1, r: 0, value: 2 },
        { q: 0, r: 0, value: 4 },
        { q: 1, r: 0, value: 8 },
        { q: 2, r: 0, value: 16 },
      ],
      { nextSpawnValues: [2, 2, 2, 2] },
    );

    // When / Then: 2+2 -> 4 (chain 1)
    api.whenSliding(Dir.WEST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(1);

    // When / Then: merged 4 + 4 -> 8 (chain 2)
    api.whenSliding(Dir.WEST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(2);

    // When / Then: merged 8 + 8 -> 16 (chain 3)
    api.whenSliding(Dir.WEST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(3);

    // When / Then: merged 16 + 16 -> 32 (chain 4)
    api.whenSliding(Dir.WEST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(4);
  });

  it('should_reset_merge_chain_when_merging_an_unrelated_pair', () => {
    // Given (Arrange): two independent pairs on different rows
    const api = HexaMergeTestAPI.create().givenBoardWithTiles(
      [
        { q: -2, r: 0, value: 2 },
        { q: -1, r: 0, value: 2 },
        { q: 0, r: -2, value: 8 },
        { q: 0, r: -1, value: 8 },
      ],
      { nextSpawnValues: [16, 16] },
    );

    // When: merge row r=0 (2+2 -> 4 at (-2,0))
    api.whenSliding(Dir.WEST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(1);

    // When: slide NORTHEAST to merge the unrelated 8+8 pair at (0,-2) and (-1,-1)
    api.whenSliding(Dir.NORTHEAST);
    expect(api.lastMergeEventPayload()?.mergeChain).toBe(1);
  });
});

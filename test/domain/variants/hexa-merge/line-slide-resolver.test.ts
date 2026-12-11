import { MergeLineTestAPI } from '../../../support/variants/hexa-merge/merge-line.test-api';

describe('Merge line compaction and single-turn fusions (FR-019, FR-020)', () => {
  it('should_slide_and_merge_once_when_line_has_gaps', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([undefined, 2, undefined, 2, 4]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenLineIs([4, 4, undefined, undefined, undefined], [4], true);
  });

  it('should_avoid_merging_new_four_again_when_line_is_two_two_four', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([2, 2, 4]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenLineIs([4, 4, undefined], [4], true);
  });

  it('should_merge_two_independent_pairs_when_line_has_four_twos', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([2, 2, 2, 2]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenLineIs([4, 4, undefined, undefined], [4, 4], true);
  });

  it('should_keep_leading_four_separate_when_trailing_twos_merge', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([4, 2, 2]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenLineIs([4, 4, undefined], [4], true);
  });

  it('should_report_no_movement_when_distinct_tiles_are_compacted', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([8, 4, 2, undefined]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenLineIs([8, 4, 2, undefined], [], false);
  });

  it('should_report_original_sources_and_destinations_when_tiles_slide_and_merge', () => {
    // Given (Arrange)
    const api = MergeLineTestAPI.create();
    api
      .givenLine([undefined, 2, undefined, 2, 4]);

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenSourceMovementsArePreserved();
  });
});

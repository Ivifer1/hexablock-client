import { MergeTileTestAPI } from '../../../support/variants/hexa-merge/merge-tile.test-api';

describe('Merge tile values and compatibility (C-003)', () => {
  it('should_produce_8_when_two_4_tiles_are_combined', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenTiles(4, 4);

    // When (Act)
    api
      .whenTryingToMerge();

    // Then (Assert)
    api
      .thenMergedValueIs(8);
  });

  it('should_produce_2048_when_two_1024_tiles_are_combined', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenTiles(1024, 1024);

    // When (Act)
    api
      .whenTryingToMerge();

    // Then (Assert)
    api
      .thenMergedValueIs(2048);
  });

  it('should_produce_no_merge_when_values_are_unequal', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenTiles(2, 4);

    // When (Act)
    api
      .whenTryingToMerge();

    // Then (Assert)
    api
      .thenNoMergeIsProduced();
  });

  it('should_reject_value_when_it_is_zero', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(0);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_value_when_it_is_negative_two', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(-2);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_value_when_it_is_one', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(1);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_value_when_it_is_three', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(3);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_value_when_it_is_six', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(6);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_value_when_it_is_fractional', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenValueToCreate(2.5);

    // When (Act)
    api
      .whenCreatingTile();

    // Then (Assert)
    api
      .thenValueIsRejected();
  });

  it('should_reject_direct_merge_when_values_are_incompatible', () => {
    // Given (Arrange)
    const api = MergeTileTestAPI.create();
    api
      .givenTiles(2, 4);

    // When (Act)
    api
      .whenMergingIncompatibleTiles();

    // Then (Assert)
    api
      .thenIncompatibleMergeIsRejected();
  });
});

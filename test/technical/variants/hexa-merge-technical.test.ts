import { MergeTechnicalMother, MergeTechnicalTestAPI } from '../../support/variants/hexa-merge/merge-technical.test-api';

describe('Merge geometry, deterministic source and bounded generic resolver', () => {
  it.each(MergeTechnicalMother.directions())('should_partition_all_nineteen_cells_once_when_direction_is_%s', (direction) => {
    // Given (Arrange)
    const api = MergeTechnicalTestAPI.create();
    api
      .givenRadiusTwoBoard(direction);

    // When (Act)
    api
      .whenPartitioningBoard();

    // Then (Assert)
    api
      .thenAllNineteenCellsArePartitionedOnce();
  });

  it('should_order_center_line_from_leading_edge_when_sliding_east', () => {
    // Given (Arrange)
    const api = MergeTechnicalTestAPI.create();
    api
      .givenRadiusTwoBoard(MergeTechnicalMother.east());

    // When (Act)
    api
      .whenPartitioningBoard();

    // Then (Assert)
    api
      .thenCenterLineIs(['2,0', '1,0', '0,0', '-1,0', '-2,0']);
  });

  it('should_order_center_line_from_leading_edge_when_sliding_west', () => {
    // Given (Arrange)
    const api = MergeTechnicalTestAPI.create();
    api
      .givenRadiusTwoBoard(MergeTechnicalMother.west());

    // When (Act)
    api
      .whenPartitioningBoard();

    // Then (Assert)
    api
      .thenCenterLineIs(['-2,0', '-1,0', '0,0', '1,0', '2,0']);
  });

  it('should_draw_same_twos_and_fours_when_seed_is_reused', () => {
    // Given (Arrange)
    const api = MergeTechnicalTestAPI.create();
    api
      .givenSeed(12345);

    // When (Act)
    api
      .whenDrawingFiftyTilesTwice();

    // Then (Assert)
    api
      .thenDrawsAreReproducibleTwosAndFours();
  });

  it('should_support_custom_mergeable_tokens_when_resolving_line', () => {
    // Given (Arrange)
    const api = MergeTechnicalTestAPI.create();
    api
      .givenMatchingFakeTokens();

    // When (Act)
    api
      .whenSlidingFakeTokens();

    // Then (Assert)
    api
      .thenFakeTokensMergeWithoutNumericTiles();
  });
});

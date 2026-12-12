import { ColorStackTestAPI } from '../../../support/variants/hexa-sort/color-stack.test-api';

describe('Sort color stack value rules', () => {
  it('should_read_top_run_when_pile_has_mixed_colors', () => {
    // Given (Arrange)
    const api = ColorStackTestAPI.create()
      .givenMixedColors();

    // When (Act)
    api
      .whenTopIsRead();

    // Then (Assert)
    api
      .thenTopShouldBeThreeRoseTilesInSix();
  });

  it('should_preserve_lower_tiles_when_top_run_is_extracted_for_transfer', () => {
    // Given (Arrange)
    const api = ColorStackTestAPI.create()
      .givenTwoEmeraldTilesAboveAmber();

    // When (Act)
    api
      .whenTopRunIsRemovedForTransfer();

    // Then (Assert)
    api
      .thenOnlyTheEmeraldRunShouldMoveWithoutChangingOriginal();
  });

  it('should_preserve_original_when_more_tiles_are_pushed', () => {
    // Given (Arrange)
    const api = ColorStackTestAPI.create()
      .givenTwoCyanTiles();

    // When (Act)
    api
      .whenThreeCyanTilesAreAdded();

    // Then (Assert)
    api
      .thenNewStackShouldHaveFiveCyanTilesWithoutChangingOriginal();
  });

});

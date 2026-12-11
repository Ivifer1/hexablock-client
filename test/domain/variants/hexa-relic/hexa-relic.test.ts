import { RelicTestAPI } from '../../../support/variants/hexa-relic/relic.test-api';

describe('Hexa Relic hands, scoring and shop', () => {
  it('should_start_with_eight_unmodified_tiles_and_empty_board_when_session_begins', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenSessionSeed(123);

    // When (Act)
    api
      .whenStarting();

    // Then (Assert)
    api
      .thenSessionStartsEmptyWithEightUnmodifiedTiles();
  });

  it('should_reject_without_effects_when_no_tiles_are_placed', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenStartedSession(123);

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenEmptyPlayIsRejectedWithoutChanges();
  });

  it('should_place_first_tile_without_consuming_hand_when_cell_is_empty', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenStartedSession(123);

    // When (Act)
    api
      .whenPlacingFirstTile();

    // Then (Assert)
    api
      .thenFirstTileIsPlacedWithoutConsumingHand();
  });

  it('should_place_second_tile_without_consuming_hand_when_distant_cell_is_empty', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenFirstTilePlaced();

    // When (Act)
    api
      .whenPlacingSecondDistantTile();

    // Then (Assert)
    api
      .thenSecondTileIsPlacedWithoutConsumingHand();
  });

  it('should_spend_one_charge_and_paint_only_target_when_wild_paint_is_used', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenStartedSession(77);

    // When (Act)
    api
      .whenPaintingFirstTile();

    // Then (Assert)
    api
      .thenOnlyFirstTileIsPaintedAndOneChargeIsSpent();
  });

  it('should_detect_single_high_tile_when_two_tiles_do_not_form_pattern', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenTwoDistantTilesPlaced();

    // When (Act)
    api
      .whenDetectingPattern();

    // Then (Assert)
    api
      .thenFallbackIsOneHighTile();
  });

  it('should_keep_all_six_unplayed_tiles_in_order_when_hand_is_played', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenTwoDistantTilesPlaced();

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenOnlyPlayedTilesAreConsumed();
  });

  it('should_detect_triangle_when_seeded_tiles_and_two_wildcards_form_triad', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenSeededTriangleReady();

    // When (Act)
    api
      .whenDetectingPattern();

    // Then (Assert)
    api
      .thenPatternIsTriangle();
  });

  it('should_trigger_geometer_and_score_over_two_hundred_when_seeded_triangle_is_played', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenSeededTriangleReady();

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenSeededTriangleTriggersGeometer();
  });

  it('should_award_279_points_when_three_cyan_tens_form_level_one_triangle_with_geometer', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenExactTriangleReady();

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenTriangleEarnsExactly279Points();
  });

  it('should_open_shop_and_reward_four_coins_when_round_score_reaches_550_exactly', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenExactTriangleReady({ roundScore: 271, handsRemaining: 2 });

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenThresholdClearsRoundAndRewardsFourCoins();
  });

  it('should_keep_round_active_without_reward_when_round_score_reaches_only_549', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenExactTriangleReady({ roundScore: 270, handsRemaining: 2 });

    // When (Act)
    api
      .whenPlayingHand();

    // Then (Assert)
    api
      .thenOnePointBelowThresholdKeepsPlaying();
  });

  it('should_pay_five_coins_for_three_choices_when_pattern_pack_is_opened', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenShopAfterDoubledTriangle();

    // When (Act)
    api
      .whenOpeningPatternPack();

    // Then (Assert)
    api
      .thenPatternPackCostsFiveCoinsAndOffersThreeChoices();
  });

  it('should_upgrade_selected_pattern_without_second_charge_when_pack_option_is_chosen', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenOpenedPatternPack();

    // When (Act)
    api
      .whenChoosingFirstPatternUpgrade();

    // Then (Assert)
    api
      .thenSelectedPatternLevelsUpWithoutAnotherCharge();
  });

  it('should_gain_three_coins_and_free_slot_when_geometer_is_sold', () => {
    // Given (Arrange)
    const api = RelicTestAPI.create();
    api
      .givenPatternUpgradeChosen();

    // When (Act)
    api
      .whenSellingGeometer();

    // Then (Assert)
    api
      .thenGeometerSaleAddsThreeCoinsAndFreesSlot();
  });

});

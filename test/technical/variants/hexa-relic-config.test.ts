import { RelicConfigMother } from '../../support/variants/hexa-relic/relic-config.mother';
import { RelicConfigTestAPI } from '../../support/variants/hexa-relic/relic-config.test-api';

describe('Relic stage and board configuration', () => {
  it('should_require_550_points_when_opening_round_is_built', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenRound(RelicConfigMother.openingRound());

    // When (Act)
    api
      .whenBuildingBlind();

    // Then (Assert)
    api
      .thenTargetIs(550);
  });

  it('should_require_1400_points_when_next_level_opens', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenRound(RelicConfigMother.nextLevelOpening());

    // When (Act)
    api
      .whenBuildingBlind();

    // Then (Assert)
    api
      .thenTargetIs(1400);
  });

  it('should_freeze_four_cells_when_glacial_boss_is_built', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenRound(RelicConfigMother.glacialBoss());

    // When (Act)
    api
      .whenBuildingBlind();

    // Then (Assert)
    api
      .thenTargetIs(1210)
      .thenGlacialBossFreezesFourNamedCells();
  });

  it('should_allow_one_hand_when_single_hand_boss_is_built', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenRound(RelicConfigMother.singleHandBoss());

    // When (Act)
    api
      .whenBuildingBlind();

    // Then (Assert)
    api
      .thenTargetIs(1390)
      .thenOnlyOneHandIsAllowed();
  });

  it('should_hide_colors_when_blind_boss_is_built', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenRound(RelicConfigMother.hiddenColorsBoss());

    // When (Act)
    api
      .whenBuildingBlind();

    // Then (Assert)
    api
      .thenTargetIs(6360)
      .thenHandColorsAreHidden();
  });

  it('should_build_19_cells_when_shape_0_is_selected', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenShapeIndex(0);

    // When (Act)
    api
      .whenBuildingShape();

    // Then (Assert)
    api
      .thenShapeHasCells(19);
  });

  it('should_build_21_cells_when_shape_1_is_selected', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenShapeIndex(1);

    // When (Act)
    api
      .whenBuildingShape();

    // Then (Assert)
    api
      .thenShapeHasCells(21);
  });

  it('should_build_23_cells_when_shape_2_is_selected', () => {
    // Given (Arrange)
    const api = RelicConfigTestAPI.create();
    api
      .givenShapeIndex(2);

    // When (Act)
    api
      .whenBuildingShape();

    // Then (Assert)
    api
      .thenShapeHasCells(23);
  });

});

import { GameModeRegistryTestAPI } from '../../support/adapters/game-mode-registry/game-mode-registry.test-api';

describe('Game mode registry adapter', () => {
  it('should_return_descriptor_values_when_identifier_is_registered', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenRegisteredLines();

    // When (Act)
    api
      .whenFindingMode();

    // Then (Assert)
    api
      .thenLinesDescriptorIsReturned();
  });

  it('should_return_absent_when_identifier_is_unknown', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenNoModes();

    // When (Act)
    api
      .whenFindingMode();

    // Then (Assert)
    api
      .thenUnknownModeIsAbsent();
  });

  it('should_reject_duplicate_identifier_when_registering_again', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenRegisteredLines();

    // When (Act)
    api
      .whenRegisteringMode();

    // Then (Assert)
    api
      .thenDuplicateIsRejected();
  });

  it('should_preserve_registration_order_when_modes_are_listed', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenLinesThenMerge();

    // When (Act)
    api
      .whenListingModes();

    // Then (Assert)
    api
      .thenRegistrationOrderIsPreserved();
  });

  it('should_make_fifth_mode_available_when_new_descriptor_is_registered', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenFifthModeToRegister();

    // When (Act)
    api
      .whenRegisteringMode();

    // Then (Assert)
    api
      .thenFifthModeIsAvailable();
  });

  it('should_retain_direct_entry_kind_when_mode_is_registered', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenEntryKind('DIRECT');

    // When (Act)
    api
      .whenFindingMode();

    // Then (Assert)
    api
      .thenEntryKindIs('DIRECT');
  });

  it('should_retain_levels_entry_kind_when_mode_is_registered', () => {
    // Given (Arrange)
    const api = GameModeRegistryTestAPI.create();
    api
      .givenEntryKind('LEVELS');

    // When (Act)
    api
      .whenFindingMode();

    // Then (Assert)
    api
      .thenEntryKindIs('LEVELS');
  });
});

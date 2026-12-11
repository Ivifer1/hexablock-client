import { InventoryTestAPI } from '../support/powerups/inventory.test-api';

describe('Immutable power-up charges', () => {
  it('should_spend_hammer_without_mutating_original_when_charge_is_consumed', () => {
    // Given (Arrange)
    const api = InventoryTestAPI.create();
    api
      .givenTwoBombsAndOneHammer();

    // When (Act)
    api
      .whenConsumingHammer();

    // Then (Assert)
    api
      .thenHammerIsSpentAndOriginalChargesStayIntact();
  });

  it('should_increase_bombs_from_two_to_five_when_three_charges_are_added', () => {
    // Given (Arrange)
    const api = InventoryTestAPI.create();
    api
      .givenHammerAlreadyConsumed();

    // When (Act)
    api
      .whenAddingThreeBombs();

    // Then (Assert)
    api
      .thenFiveBombsAreAvailableWithoutChangingPreviousInventory();
  });
});

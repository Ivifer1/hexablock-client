import { PowerUpInventory } from '../../../src/domain/powerups';

export class InventoryMother {
  public static twoBombsAndOneHammer(): PowerUpInventory {
    return PowerUpInventory.create({ bomb: 2, hammer: 1 });
  }
}

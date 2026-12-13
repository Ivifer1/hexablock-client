import type { PowerUpInventory } from '../../../src/domain/powerups';
import { InventoryMother } from './inventory.mother';

export class InventoryTestAPI {
  private original!: PowerUpInventory;
  private current!: PowerUpInventory;
  private before!: PowerUpInventory;
  public static create(): InventoryTestAPI { return new InventoryTestAPI(); }
  public givenTwoBombsAndOneHammer(): this {
    this.original = InventoryMother.twoBombsAndOneHammer();
    this.current = this.original;
    this.before = this.current;
    return this;
  }
  public givenHammerAlreadyConsumed(): this {
    this.givenTwoBombsAndOneHammer();
    this.current = this.current.consume('hammer');
    this.before = this.current;
    return this;
  }
  public whenConsumingHammer(): this { this.current = this.current.consume('hammer'); return this; }
  public whenAddingThreeBombs(): this { this.current = this.current.add('bomb', 3); return this; }
  public thenHammerIsSpentAndOriginalChargesStayIntact(): this {
    expect(this.current.has('hammer')).toBe(false);
    expect(this.current.getCount('bomb')).toBe(2);
    expect(this.original.getCount('bomb')).toBe(2);
    expect(this.original.has('hammer')).toBe(true);
    return this;
  }
  public thenFiveBombsAreAvailableWithoutChangingPreviousInventory(): this {
    expect(this.current.getCount('bomb')).toBe(5);
    expect(this.current.has('hammer')).toBe(false);
    expect(this.before.getCount('bomb')).toBe(2);
    expect(this.before.has('hammer')).toBe(false);
    return this;
  }
}

/**
 * PowerUpInventory (Immutable Value Object)
 *
 * Tracks consumable power-up charges by identifier. Reusable across any
 * HexaBlock variant that enables active power-ups.
 */
export class PowerUpInventory {
  private readonly counts: Readonly<Record<string, number>>;

  private constructor(counts: Readonly<Record<string, number>>) {
    this.counts = Object.freeze({ ...counts });
  }

  public static create(initial: Readonly<Record<string, number>> = {}): PowerUpInventory {
    const normalized: Record<string, number> = {};
    for (const [id, count] of Object.entries(initial)) {
      normalized[id] = Math.max(0, Math.floor(count));
    }
    return new PowerUpInventory(normalized);
  }

  public getCount(id: string): number {
    return this.counts[id] ?? 0;
  }

  public has(id: string): boolean {
    return this.getCount(id) > 0;
  }

  public add(id: string, amount = 1): PowerUpInventory {
    const safeAmount = Math.max(0, Math.floor(amount));
    return new PowerUpInventory({
      ...this.counts,
      [id]: this.getCount(id) + safeAmount,
    });
  }

  public consume(id: string): PowerUpInventory {
    const current = this.getCount(id);
    if (current <= 0) {
      return this;
    }
    return new PowerUpInventory({
      ...this.counts,
      [id]: current - 1,
    });
  }

  public toRecord(): Readonly<Record<string, number>> {
    return this.counts;
  }
}

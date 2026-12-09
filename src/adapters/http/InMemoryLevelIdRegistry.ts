/**
 * InMemoryLevelIdRegistry (HTTP Adapter Support)
 *
 * Tracks bidirectional mappings between domain level numbers (1-based order)
 * and backend level IDs (e.g. "sort-001", "fit-003") per local variant ID.
 */
export class InMemoryLevelIdRegistry {
  private readonly orderToRemoteId = new Map<string, Map<number, string>>();
  private readonly remoteIdToOrder = new Map<string, Map<string, number>>();

  public register(variantId: string, levelNumber: number, remoteId: string): void {
    if (!Number.isInteger(levelNumber) || levelNumber < 1 || remoteId.trim().length === 0) {
      return;
    }

    let byOrder = this.orderToRemoteId.get(variantId);
    if (!byOrder) {
      byOrder = new Map<number, string>();
      this.orderToRemoteId.set(variantId, byOrder);
    }
    byOrder.set(levelNumber, remoteId);

    let byRemote = this.remoteIdToOrder.get(variantId);
    if (!byRemote) {
      byRemote = new Map<string, number>();
      this.remoteIdToOrder.set(variantId, byRemote);
    }
    byRemote.set(remoteId, levelNumber);
  }

  public resolveRemoteId(variantId: string, levelNumber: number): string | undefined {
    return this.orderToRemoteId.get(variantId)?.get(levelNumber);
  }

  public resolveLevelNumber(variantId: string, remoteId: string): number | undefined {
    const mapped = this.remoteIdToOrder.get(variantId)?.get(remoteId);
    if (mapped !== undefined) {
      return mapped;
    }

    const numeric = Number(remoteId);
    if (Number.isInteger(numeric) && numeric >= 1) {
      return numeric;
    }

    const trailingDigits = /-(\d+)$/.exec(remoteId);
    if (trailingDigits) {
      const parsed = Number(trailingDigits[1]);
      if (Number.isInteger(parsed) && parsed >= 1) {
        return parsed;
      }
    }

    return undefined;
  }
}

import type { IProgressRepository } from '../../application/ports';
import { GameProgress, type VariantId } from '../../domain/progress';

function mergeProgress(
  variantId: VariantId,
  first: GameProgress | undefined,
  second: GameProgress | undefined,
): GameProgress | undefined {
  if (!first) return second;
  if (!second) return first;

  let merged = first;
  if (second.bestScore > merged.bestScore) {
    merged = merged.withHighScore(second.bestScore);
  }
  for (const [levelKey, stars] of Object.entries(second.toStarsRecord())) {
    const levelNumber = Number(levelKey);
    if (Number.isInteger(levelNumber) && levelNumber >= 1) {
      merged = merged.withCompletedLevel(levelNumber, stars);
    }
  }
  return merged;
}

/**
 * HybridProgressRepository (Adapters Layer — GoF Composite / Offline-First Proxy)
 *
 * Always writes progress to local storage first so offline sessions persist
 * across restarts, then attempts remote synchronization when a remote
 * repository is configured.
 */
export class HybridProgressRepository implements IProgressRepository {
  public constructor(
    private readonly local: IProgressRepository,
    private readonly remote?: IProgressRepository,
  ) {}

  public async findByVariant(variantId: VariantId): Promise<GameProgress | undefined> {
    const localProgress = await this.local.findByVariant(variantId);
    if (!this.remote) {
      return localProgress;
    }

    try {
      const remoteProgress = await this.remote.findByVariant(variantId);
      const merged = mergeProgress(variantId, localProgress, remoteProgress);
      if (merged && merged !== localProgress) {
        await this.local.save(merged);
      }
      return merged;
    } catch {
      return localProgress;
    }
  }

  public async save(progress: GameProgress): Promise<void> {
    await this.local.save(progress);
    if (!this.remote) {
      return;
    }
    try {
      await this.remote.save(progress);
    } catch {
      // Offline-first: local persistence already succeeded; remote sync will retry later.
    }
  }
}

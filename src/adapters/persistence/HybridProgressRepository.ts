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

export interface HybridProgressRepositoryOptions {
  readonly canSyncRemote?: () => boolean;
  readonly getScope?: () => string;
}

/**
 * HybridProgressRepository (Adapters Layer — GoF Composite / Offline-First Proxy)
 *
 * Always writes progress to local storage first so offline sessions persist
 * across restarts, then attempts remote synchronization when a remote
 * repository is configured and the active session is allowed to sync.
 * Guards against cross-account contamination if the active session changes while
 * a remote read is in flight.
 */
export class HybridProgressRepository implements IProgressRepository {
  private readonly canSyncRemote: () => boolean;
  private readonly getScope?: () => string;

  public constructor(
    private readonly local: IProgressRepository,
    private readonly remote?: IProgressRepository,
    options: HybridProgressRepositoryOptions = {},
  ) {
    this.canSyncRemote = options.canSyncRemote ?? (() => true);
    this.getScope = options.getScope;
  }

  public async findByVariant(variantId: VariantId): Promise<GameProgress | undefined> {
    const scopeBefore = this.getScope?.();
    const localProgress = await this.local.findByVariant(variantId);
    if (!this.remote || !this.canSyncRemote()) {
      return localProgress;
    }

    try {
      const remoteProgress = await this.remote.findByVariant(variantId);
      if (this.hasScopeChanged(scopeBefore)) {
        return undefined;
      }
      const merged = mergeProgress(variantId, localProgress, remoteProgress);
      if (merged && merged !== localProgress) {
        await this.local.save(merged);
      }
      return merged;
    } catch {
      return this.hasScopeChanged(scopeBefore) ? undefined : localProgress;
    }
  }

  public async save(progress: GameProgress): Promise<void> {
    const scopeBefore = this.getScope?.();
    await this.local.save(progress);
    if (!this.remote || !this.canSyncRemote() || this.hasScopeChanged(scopeBefore)) {
      return;
    }
    try {
      await this.remote.save(progress);
    } catch {
      // Offline-first: local persistence already succeeded; remote sync will retry later.
    }
  }

  private hasScopeChanged(scopeBefore: string | undefined): boolean {
    return this.getScope !== undefined && this.getScope() !== scopeBefore;
  }
}

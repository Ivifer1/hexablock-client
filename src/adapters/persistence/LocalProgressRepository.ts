import type { IKeyValueStoragePort, IProgressRepository } from '../../application/ports';
import { GameProgress, type VariantId } from '../../domain/progress';

interface StoredProgressPayload {
  readonly bestScore?: unknown;
  readonly starsByLevel?: unknown;
}

const PROGRESS_KEY_PREFIX = 'hexablock:progress:';

function mergeMonotonicProgress(
  variantId: VariantId,
  existing: GameProgress | undefined,
  incoming: GameProgress,
): GameProgress {
  let merged = existing ?? GameProgress.initial(variantId);
  if (incoming.bestScore > merged.bestScore) {
    merged = merged.withHighScore(incoming.bestScore);
  }
  for (const [levelKey, stars] of Object.entries(incoming.toStarsRecord())) {
    const levelNumber = Number(levelKey);
    if (Number.isInteger(levelNumber) && levelNumber >= 1) {
      merged = merged.withCompletedLevel(levelNumber, stars);
    }
  }
  return merged;
}

function isValidPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}

function isValidStarRating(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3;
}

function applyStoredStars(
  progress: GameProgress,
  starsByLevel: unknown,
): GameProgress {
  if (!starsByLevel || typeof starsByLevel !== 'object') {
    return progress;
  }
  let next = progress;
  for (const [levelKey, starsValue] of Object.entries(
    starsByLevel as Record<string, unknown>,
  )) {
    const levelNumber = Number(levelKey);
    if (isValidPositiveInt(levelNumber) && isValidStarRating(starsValue)) {
      next = next.withCompletedLevel(levelNumber, starsValue);
    }
  }
  return next;
}

function deserializeProgress(variantId: VariantId, raw: string): GameProgress | undefined {
  try {
    const parsed = JSON.parse(raw) as StoredProgressPayload;
    if (!parsed || typeof parsed !== 'object') {
      return undefined;
    }
    let progress = GameProgress.initial(variantId);
    if (typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) && parsed.bestScore > 0) {
      progress = progress.withHighScore(Math.floor(parsed.bestScore));
    }
    return applyStoredStars(progress, parsed.starsByLevel);
  } catch {
    return undefined;
  }
}

/**
 * LocalProgressRepository (Adapters Layer — IProgressRepository)
 *
 * Persists per-variant GameProgress (high scores, completed levels, stars)
 * into any IKeyValueStoragePort using monotonic domain merges.
 */
export class LocalProgressRepository implements IProgressRepository {
  public constructor(
    private readonly storage: IKeyValueStoragePort,
    private readonly keyPrefix: string = PROGRESS_KEY_PREFIX,
  ) {}

  public async findByVariant(variantId: VariantId): Promise<GameProgress | undefined> {
    const raw = await this.storage.getItem(this.keyFor(variantId));
    if (!raw) {
      return undefined;
    }
    return deserializeProgress(variantId, raw);
  }

  public async save(progress: GameProgress): Promise<void> {
    const existing = await this.findByVariant(progress.variantId);
    const merged = mergeMonotonicProgress(progress.variantId, existing, progress);
    const serialized = JSON.stringify({
      bestScore: merged.bestScore,
      starsByLevel: merged.toStarsRecord(),
    });
    await this.storage.setItem(this.keyFor(progress.variantId), serialized);
  }

  private keyFor(variantId: VariantId): string {
    return `${this.keyPrefix}${variantId}`;
  }
}

import type { GameProgress } from '../../domain/progress/game-progress';
import type { VariantId } from '../../domain/progress/variant-id';

/**
 * IProgressRepository (Application Output Port - Clean Architecture / DIP)
 *
 * Intent-based persistence port for loading and saving player GameProgress
 * per variant without coupling to local storage or remote HTTP adapters (BR-004-4).
 */
export interface IProgressRepository {
  findByVariant(variantId: VariantId): Promise<GameProgress | undefined>;
  save(progress: GameProgress): Promise<void>;
}

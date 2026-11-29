import type { Level } from '../../domain/level/level';
import type { LevelId } from '../../domain/level/level-id';
import type { VariantId } from '../../domain/progress/variant-id';
import type { ICoord } from '../../domain/topology/icoord';

/**
 * ILevelSource<TCell, TPiece, TCoord> (Application Output Port - DIP)
 *
 * Intent-based catalog/repository port for loading Level Aggregate Roots
 * without coupling to JSON files, local storage, or remote HTTP APIs.
 */
export interface ILevelSource<TCell, TPiece, TCoord extends ICoord> {
  findById(levelId: LevelId): Promise<Level<TCell, TPiece, TCoord> | undefined>;
  findAllByVariant(variantId: VariantId): Promise<readonly Level<TCell, TPiece, TCoord>[]>;
}

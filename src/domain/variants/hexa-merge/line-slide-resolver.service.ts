import { tryMerge, type IMergeable } from '../../rules/imergeable';

export interface LineSlideMovement<T> {
  readonly fromIndex: number;
  readonly toIndex: number;
  readonly item: T;
  readonly merged: boolean;
}

export interface LineSlideResult<T extends IMergeable<T>> {
  readonly cells: readonly (T | undefined)[];
  readonly mergedItems: readonly T[];
  readonly mergedIndices: readonly number[];
  readonly movements: readonly LineSlideMovement<T>[];
  readonly moved: boolean;
}

/**
 * LineSlideResolverService (Domain Service - Bounded Generics C-003)
 *
 * Pure bounded-generic single-line compaction and merge resolver.
 * Enforces the classic 2048 single-merge-per-turn rule: a tile produced by
 * a merge cannot merge a second time during the same slide.
 */
export class LineSlideResolverService {
  // Constraint `T extends IMergeable<T>` guarantees tiles encapsulate their own merge rule.
  public resolveLine<T extends IMergeable<T>>(
    line: readonly (T | undefined)[],
  ): LineSlideResult<T> {
    const compact: { readonly fromIndex: number; readonly item: T }[] = [];
    for (let i = 0; i < line.length; i += 1) {
      const cell = line[i];
      if (cell !== undefined) {
        compact.push({ fromIndex: i, item: cell });
      }
    }

    const resolved: (T | undefined)[] = [];
    const mergedItems: T[] = [];
    const mergedIndices: number[] = [];
    const movements: LineSlideMovement<T>[] = [];

    let index = 0;
    while (index < compact.length) {
      const current = compact[index];
      const next = compact[index + 1];
      const merged = next !== undefined ? tryMerge(current.item, next.item) : undefined;
      const toIndex = resolved.length;

      if (merged !== undefined) {
        mergedIndices.push(toIndex);
        mergedItems.push(merged);
        resolved.push(merged);
        movements.push(
          Object.freeze({ fromIndex: current.fromIndex, toIndex, item: current.item, merged: true }),
          Object.freeze({ fromIndex: next.fromIndex, toIndex, item: next.item, merged: true }),
        );
        index += 2;
      } else {
        resolved.push(current.item);
        if (current.fromIndex !== toIndex) {
          movements.push(
            Object.freeze({ fromIndex: current.fromIndex, toIndex, item: current.item, merged: false }),
          );
        }
        index += 1;
      }
    }

    while (resolved.length < line.length) {
      resolved.push(undefined);
    }

    const moved = mergedItems.length > 0 || this.hasPositionChanged(line, resolved);

    return Object.freeze({
      cells: Object.freeze(resolved),
      mergedItems: Object.freeze(mergedItems),
      mergedIndices: Object.freeze(mergedIndices),
      movements: Object.freeze(movements),
      moved,
    });
  }

  private hasPositionChanged<T>(
    before: readonly (T | undefined)[],
    after: readonly (T | undefined)[],
  ): boolean {
    for (let i = 0; i < before.length; i += 1) {
      if (before[i] !== after[i]) {
        return true;
      }
    }
    return false;
  }
}

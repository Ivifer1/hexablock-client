/**
 * IMergeable<T> (Capability Interface - Bounded Generics C-003)
 *
 * Contract for any tile or stack payload that can combine with a compatible
 * neighbor to produce a merged result without revealing concrete variant types.
 */
export interface IMergeable<T> {
  canMergeWith(other: T): boolean;
  mergeWith(other: T): T;
}

/**
 * Pure bounded-generic domain utility that merges two mergeable items when
 * compatible, or returns undefined otherwise.
 */
// Constraint `T extends IMergeable<T>` guarantees items know their own merge rules.
export function tryMerge<T extends IMergeable<T>>(first: T, second: T): T | undefined {
  if (!first.canMergeWith(second)) {
    return undefined;
  }
  return first.mergeWith(second);
}

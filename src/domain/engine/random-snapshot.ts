/**
 * RandomSnapshot (Data Type / GoF Memento State)
 *
 * Encapsulates an immutable PRNG state value captured via IRandom.snapshot()
 * to support deterministic anti-cheat Undo/Redo restoration (UC-003).
 */
export interface RandomSnapshot {
  readonly value: number;
}

export function createRandomSnapshot(value: number): RandomSnapshot {
  if (!Number.isInteger(value)) {
    throw new Error(`RandomSnapshot value must be a finite integer. Received: ${value}`);
  }
  return Object.freeze({ value });
}

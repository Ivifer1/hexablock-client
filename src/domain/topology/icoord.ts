/**
 * ICoord (Capability Interface - Bounded Generics C-003)
 *
 * Minimal spatial coordinate contract required by the generic Board<TCell, TCoord, TDirection>.
 * Any grid geometry (hexagonal, triangular, square) implements ICoord to plug into
 * Board and BoardBuilder without modifying board or engine code.
 */
export interface ICoord {
  /** Deterministic unique serialization key for Map/Set indexing. */
  readonly key: string;
  /** Human-readable coordinate representation for domain diagnostics. */
  toString(): string;
}

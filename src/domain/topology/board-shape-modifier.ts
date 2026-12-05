import type { IBoardShape } from './board-shape';
import type { ICoord } from './icoord';

/**
 * IBoardShapeModifier<TCoord> (GoF Strategy / Decorator factory over IBoardShape)
 *
 * Generic, geometry- and variant-agnostic transformation that produces a new
 * immutable IBoardShape<TCoord> from an existing one (e.g. carving holes,
 * masking rings, or composing multiple map modifiers).
 */
// Constraint `TCoord extends ICoord` guarantees coordinate identity via `.key` across any grid geometry.
export interface IBoardShapeModifier<TCoord extends ICoord> {
  apply(shape: IBoardShape<TCoord>): IBoardShape<TCoord>;
}

/**
 * FilteredBoardShape<TCoord> (GoF Decorator implementing IBoardShape<TCoord>)
 *
 * Immutable board shape view that retains only coordinates accepted by a predicate
 * without depending on a concrete coordinate or grid geometry.
 */
export class FilteredBoardShape<TCoord extends ICoord> implements IBoardShape<TCoord> {
  private readonly coordsByKey: ReadonlyMap<string, TCoord>;
  private readonly coordsList: readonly TCoord[];
  public readonly radius?: number;

  public constructor(base: IBoardShape<TCoord>, predicate: (coord: TCoord) => boolean) {
    const map = new Map<string, TCoord>();
    for (const coord of base.allCoords()) {
      if (predicate(coord) && !map.has(coord.key)) {
        map.set(coord.key, coord);
      }
    }
    if (map.size === 0) {
      throw new Error('Board shape modifier cannot remove every cell from the board.');
    }
    this.coordsByKey = map;
    this.coordsList = Object.freeze(Array.from(map.values()));
    this.radius = base.radius;
    Object.freeze(this);
  }

  public get cellCount(): number {
    return this.coordsByKey.size;
  }

  public contains(coord: TCoord | null | undefined): boolean {
    if (!coord) {
      return false;
    }
    return this.coordsByKey.has(coord.key);
  }

  public allCoords(): TCoord[] {
    return [...this.coordsList];
  }
}

/**
 * CarveHolesShapeModifier<TCoord> (GoF Strategy implementing IBoardShapeModifier)
 *
 * Removes a set of blocked/hole coordinates from any IBoardShape<TCoord>.
 * Reusable across any variant (Hexa Sort, Hexa Lines, Hexa Merge, Hexa Fit)
 * and any grid geometry (hexagonal, triangular, square).
 */
export class CarveHolesShapeModifier<TCoord extends ICoord>
  implements IBoardShapeModifier<TCoord>
{
  private readonly excludedKeys: ReadonlySet<string>;

  public constructor(holes: Iterable<TCoord>) {
    const keys = new Set<string>();
    for (const hole of holes) {
      keys.add(hole.key);
    }
    this.excludedKeys = keys;
    Object.freeze(this);
  }

  public apply(shape: IBoardShape<TCoord>): IBoardShape<TCoord> {
    if (this.excludedKeys.size === 0) {
      return shape;
    }
    return new FilteredBoardShape<TCoord>(shape, (coord) => !this.excludedKeys.has(coord.key));
  }
}

/**
 * CompositeBoardShapeModifier<TCoord> (GoF Composite implementing IBoardShapeModifier)
 *
 * Applies an ordered sequence of IBoardShapeModifier<TCoord> instances to a base shape.
 */
export class CompositeBoardShapeModifier<TCoord extends ICoord>
  implements IBoardShapeModifier<TCoord>
{
  private readonly modifiers: readonly IBoardShapeModifier<TCoord>[];

  public constructor(modifiers: Iterable<IBoardShapeModifier<TCoord>>) {
    this.modifiers = Object.freeze(Array.from(modifiers));
    Object.freeze(this);
  }

  public apply(shape: IBoardShape<TCoord>): IBoardShape<TCoord> {
    let current = shape;
    for (const modifier of this.modifiers) {
      current = modifier.apply(current);
    }
    return current;
  }
}

import { BoardBuilder } from '../../../src/domain/board/board-builder';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { BoardShape, type IBoardShape } from '../../../src/domain/topology/board-shape';
import {
  CarveHolesShapeModifier,
  CompositeBoardShapeModifier,
  FilteredBoardShape,
} from '../../../src/domain/topology/board-shape-modifier';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../src/domain/topology/hex-geometry-factory';
import type { ICoord } from '../../../src/domain/topology/icoord';
import { HexaLinesVariantFactory } from '../../../src/domain/variants/hexa-lines';
import { HexaSortVariantFactory } from '../../../src/domain/variants/hexa-sort';

class SquareCoord implements ICoord {
  public readonly key: string;

  public constructor(
    public readonly x: number,
    public readonly y: number,
  ) {
    this.key = `${x},${y}`;
  }

  public equals(other: ICoord): boolean {
    return this.key === other.key;
  }
}

function createSquareShape(size: number): IBoardShape<SquareCoord> {
  const coords: SquareCoord[] = [];
  for (let x = 0; x < size; x += 1) {
    for (let y = 0; y < size; y += 1) {
      coords.push(new SquareCoord(x, y));
    }
  }
  const byKey = new Map(coords.map((c) => [c.key, c]));
  return {
    cellCount: coords.length,
    contains: (coord) => Boolean(coord && byKey.has(coord.key)),
    allCoords: () => [...coords],
  };
}

describe('Generic IBoardShapeModifier<TCoord> (OCP & geometry-agnostic extensibility)', () => {
  it('should_carve_holes_immutably_from_hex_shape_without_mutating_base_shape', () => {
    const base = BoardShape.hexagonal(2);
    const modifier = new CarveHolesShapeModifier<HexCoord>([
      new HexCoord(0, 0),
      new HexCoord(1, -1),
    ]);

    const modified = modifier.apply(base);

    expect(base.cellCount).toBe(19);
    expect(modified.cellCount).toBe(17);
    expect(modified.contains(new HexCoord(0, 0))).toBe(false);
    expect(modified.contains(new HexCoord(1, -1))).toBe(false);
    expect(modified.contains(new HexCoord(1, 0))).toBe(true);
  });

  it('should_apply_identical_carve_holes_modifier_to_non_hexagonal_grid_geometry', () => {
    const square3x3 = createSquareShape(3);
    const modifier = new CarveHolesShapeModifier<SquareCoord>([new SquareCoord(1, 1)]);

    const modified = modifier.apply(square3x3);

    expect(modified.cellCount).toBe(8);
    expect(modified.contains(new SquareCoord(1, 1))).toBe(false);
    expect(modified.contains(new SquareCoord(0, 0))).toBe(true);
  });

  it('should_compose_multiple_shape_modifiers_in_order_via_composite_modifier', () => {
    const base = BoardShape.hexagonal(2);
    const composite = new CompositeBoardShapeModifier<HexCoord>([
      new CarveHolesShapeModifier<HexCoord>([new HexCoord(0, 0)]),
      new CarveHolesShapeModifier<HexCoord>([new HexCoord(-1, 0), new HexCoord(1, 0)]),
    ]);

    const modified = composite.apply(base);

    expect(modified.cellCount).toBe(16);
    expect(modified.contains(new HexCoord(0, 0))).toBe(false);
    expect(modified.contains(new HexCoord(-1, 0))).toBe(false);
    expect(modified.contains(new HexCoord(1, 0))).toBe(false);
  });

  it('should_throw_when_modifier_removes_all_cells_from_board_shape', () => {
    const singleCell = BoardShape.fromCoords([new HexCoord(0, 0)]);
    const modifier = new CarveHolesShapeModifier<HexCoord>([new HexCoord(0, 0)]);

    expect(() => modifier.apply(singleCell)).toThrow(/cannot remove every cell/i);
    expect(() => new FilteredBoardShape(singleCell, () => false)).toThrow(
      /cannot remove every cell/i,
    );
  });

  it('should_apply_shape_modifiers_fluently_through_generic_board_builder', () => {
    const board = BoardBuilder.fromFactory<string, HexCoord, HexDirection>(
      new HexGeometryFactory(),
    )
      .withRegularShape(2)
      .withShapeModifier(new CarveHolesShapeModifier<HexCoord>([new HexCoord(0, 0)]))
      .build();

    expect(board.shape.cellCount).toBe(18);
    expect(board.hasCell(new HexCoord(0, 0))).toBe(false);
    expect(board.hasCell(new HexCoord(1, 0))).toBe(true);
  });

  it('should_reuse_same_shape_modifier_across_hexa_sort_and_hexa_lines_factories', () => {
    const centerHole = new CarveHolesShapeModifier<HexCoord>([new HexCoord(0, 0)]);

    const sortFactory = new HexaSortVariantFactory({ shapeModifiers: [centerHole] });
    const sortState = sortFactory.createInitialState(
      sortFactory.createPieceSource(new SeededRandom(1)),
    );

    const linesFactory = new HexaLinesVariantFactory({ shapeModifiers: [centerHole] });
    const linesState = linesFactory.createInitialState(
      linesFactory.createPieceSource(new SeededRandom(1)),
    );

    expect(sortState.board.shape.cellCount).toBe(18);
    expect(sortState.board.hasCell(new HexCoord(0, 0))).toBe(false);

    expect(linesState.board.shape.cellCount).toBe(60);
    expect(linesState.board.hasCell(new HexCoord(0, 0))).toBe(false);
  });
});

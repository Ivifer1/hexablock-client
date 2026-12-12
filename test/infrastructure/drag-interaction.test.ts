import {
  computePieceCentroidSvgOffset,
  isPointInsideBounds,
  type BoardBounds,
} from '../../src/infrastructure/game/dragInteraction';

describe('UC-010 Shared Hexa Fit & Hexa Lines Drag Interaction Math', () => {
  it('should_return_true_when_point_is_inside_board_bounds', () => {
    // Given (Arrange)
    const bounds: BoardBounds = { x: 20, y: 100, width: 340, height: 340 };

    // When (Act)
    const inside = isPointInsideBounds(190, 270, bounds);

    // Then (Assert)
    expect(inside).toBe(true);
  });

  it('should_return_false_when_point_is_outside_board_bounds', () => {
    // Given (Arrange)
    const bounds: BoardBounds = { x: 20, y: 100, width: 340, height: 340 };

    // When (Act)
    const above = isPointInsideBounds(190, 50, bounds);
    const missingBounds = isPointInsideBounds(190, 270, null);

    // Then (Assert)
    expect(above).toBe(false);
    expect(missingBounds).toBe(false);
  });

  it('should_compute_visual_centroid_offset_when_piece_has_multiple_cells', () => {
    // Given (Arrange)
    const singleCell = [{ q: 0, r: 0 }];
    const horizontalBar = [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: 2, r: 0 },
    ];

    // When (Act)
    const singleOffset = computePieceCentroidSvgOffset(singleCell, 20);
    const barOffset = computePieceCentroidSvgOffset(horizontalBar, 20);

    // Then (Assert)
    expect(singleOffset).toEqual({ x: 0, y: 0 });
    expect(barOffset.x).toBeGreaterThan(0);
    expect(barOffset.y).toBe(0);
  });
});

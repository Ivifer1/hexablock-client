import {
  boardPointToScreenPoint,
  buildRoundedPolygonPath,
  computeBoardViewport,
  screenPointToBoardPoint,
} from '../../../src/infrastructure/board/BoardViewportMath';

describe('BoardViewportMath (Viewport Fitting & Generic Polygon Paths)', () => {
  it('should_center_board_and_invert_screen_points_accurately_when_viewport_aspect_differs', () => {
    // Given (Arrange)
    const bounds = { minX: -100, minY: -50, width: 200, height: 100 };

    // When (Act)
    const viewport = computeBoardViewport(bounds, 400, 400, 0.1);
    const boardOrigin = { x: 25, y: -15 };
    const screenPoint = boardPointToScreenPoint(boardOrigin, viewport);
    const invertedBoardPoint = screenPointToBoardPoint(screenPoint, viewport);

    // Then (Assert)
    expect(viewport.scale).toBeGreaterThan(0);
    expect(viewport.offsetY).toBeGreaterThan(viewport.offsetX);
    expect(invertedBoardPoint.x).toBeCloseTo(boardOrigin.x, 5);
    expect(invertedBoardPoint.y).toBeCloseTo(boardOrigin.y, 5);
  });

  it('should_build_closed_rounded_svg_path_when_given_triangle_or_hexagon_vertices', () => {
    // Given (Arrange)
    const triangleVertices = [
      { x: 0, y: -20 },
      { x: 18, y: 12 },
      { x: -18, y: 12 },
    ];

    // When (Act)
    const roundedPath = buildRoundedPolygonPath(triangleVertices, 0.14);
    const sharpPath = buildRoundedPolygonPath(triangleVertices, 0);

    // Then (Assert)
    expect(roundedPath.startsWith('M ')).toBe(true);
    expect(roundedPath.endsWith(' Z')).toBe(true);
    expect(roundedPath.match(/Q /g)).toHaveLength(3);

    expect(sharpPath.startsWith('M ')).toBe(true);
    expect(sharpPath.endsWith(' Z')).toBe(true);
    expect(sharpPath.includes('Q ')).toBe(false);
  });
});

import { HexDirection } from '../../domain/topology/hex-direction';

export const DEFAULT_SWIPE_MIN_DISTANCE = 28;

/**
 * Clockwise 60-degree sectors starting at EAST (0 deg) in screen coordinates (Y down),
 * matching pointy-top HexGridLayout axial directions:
 * 0: [-30,  30) -> EAST
 * 1: [ 30,  90) -> SOUTHEAST
 * 2: [ 90, 150) -> SOUTHWEST
 * 3: [150, 210) -> WEST
 * 4: [210, 270) -> NORTHWEST
 * 5: [270, 330) -> NORTHEAST
 */
const SECTOR_DIRECTIONS: readonly HexDirection[] = Object.freeze([
  HexDirection.EAST,
  HexDirection.SOUTHEAST,
  HexDirection.SOUTHWEST,
  HexDirection.WEST,
  HexDirection.NORTHWEST,
  HexDirection.NORTHEAST,
]);

/**
 * Pure UI helper that quantizes a 2D swipe vector (dx, dy) into one of the
 * 6 HexDirections (P-14), or returns null if the swipe is shorter than minDistance.
 */
export function resolveSwipeDirection(
  dx: number,
  dy: number,
  minDistance: number = DEFAULT_SWIPE_MIN_DISTANCE,
): HexDirection | null {
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance < minDistance) {
    return null;
  }

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const shifted = (((angleDeg + 30) % 360) + 360) % 360;
  const sector = Math.floor(shifted / 60) % 6;
  return SECTOR_DIRECTIONS[sector];
}

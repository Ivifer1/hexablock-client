import { HexDirection } from '../../src/domain/topology/hex-direction';
import {
  DEFAULT_SWIPE_MIN_DISTANCE,
  resolveSwipeDirection,
} from '../../src/infrastructure/game/mergeSwipeDirection';

describe('resolveSwipeDirection (P-14 60-degree hex swipe quantization)', () => {
  it('should_quantize_swipe_vectors_into_six_hex_directions_when_distance_exceeds_threshold', () => {
    // Arrange
    const d = 60;
    const cos60 = Math.cos(Math.PI / 3);
    const sin60 = Math.sin(Math.PI / 3);

    // Act
    const directions = [
      resolveSwipeDirection(d, 0),
      resolveSwipeDirection(d * cos60, d * sin60),
      resolveSwipeDirection(-d * cos60, d * sin60),
      resolveSwipeDirection(-d, 0),
      resolveSwipeDirection(-d * cos60, -d * sin60),
      resolveSwipeDirection(d * cos60, -d * sin60),
    ];

    // Assert
    expect(directions).toEqual([
      HexDirection.EAST,
      HexDirection.SOUTHEAST,
      HexDirection.SOUTHWEST,
      HexDirection.WEST,
      HexDirection.NORTHWEST,
      HexDirection.NORTHEAST,
    ]);
  });

  it('should_return_null_when_swipe_distance_is_below_minimum_threshold', () => {
    // Arrange
    const tiny = DEFAULT_SWIPE_MIN_DISTANCE - 1;

    // Act
    const results = [
      resolveSwipeDirection(0, 0),
      resolveSwipeDirection(tiny, 0),
      resolveSwipeDirection(0, -tiny),
    ];

    // Assert
    expect(results).toEqual([null, null, null]);
  });

  it('should_respect_custom_minimum_distance_threshold_when_provided', () => {
    // Arrange
    const minDistance = 20;

    // Act
    const below = resolveSwipeDirection(15, 0, minDistance);
    const above = resolveSwipeDirection(25, 0, minDistance);

    // Assert
    expect(below).toBeNull();
    expect(above).toBe(HexDirection.EAST);
  });
});

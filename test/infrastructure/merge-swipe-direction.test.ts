import { HexDirection } from '../../src/domain/topology/hex-direction';
import {
  DEFAULT_SWIPE_MIN_DISTANCE,
  resolveSwipeDirection,
} from '../../src/infrastructure/game/mergeSwipeDirection';

describe('resolveSwipeDirection (P-14 60-degree hex swipe quantization)', () => {
  it('should_quantize_swipe_vectors_into_six_hex_directions_when_distance_exceeds_threshold', () => {
    // Given (Arrange): canonical unit vectors aligned with pointy-top hex axes (screen Y down)
    const d = 60;
    const cos60 = Math.cos(Math.PI / 3);
    const sin60 = Math.sin(Math.PI / 3);

    // When & Then (Act & Assert)
    expect(resolveSwipeDirection(d, 0)).toBe(HexDirection.EAST);
    expect(resolveSwipeDirection(d * cos60, d * sin60)).toBe(HexDirection.SOUTHEAST);
    expect(resolveSwipeDirection(-d * cos60, d * sin60)).toBe(HexDirection.SOUTHWEST);
    expect(resolveSwipeDirection(-d, 0)).toBe(HexDirection.WEST);
    expect(resolveSwipeDirection(-d * cos60, -d * sin60)).toBe(HexDirection.NORTHWEST);
    expect(resolveSwipeDirection(d * cos60, -d * sin60)).toBe(HexDirection.NORTHEAST);
  });

  it('should_return_null_when_swipe_distance_is_below_minimum_threshold', () => {
    // Given (Arrange)
    const tiny = DEFAULT_SWIPE_MIN_DISTANCE - 1;

    // When & Then (Act & Assert)
    expect(resolveSwipeDirection(0, 0)).toBeNull();
    expect(resolveSwipeDirection(tiny, 0)).toBeNull();
    expect(resolveSwipeDirection(0, -tiny)).toBeNull();
  });

  it('should_respect_custom_minimum_distance_threshold_when_provided', () => {
    // Given (Arrange) & When & Then
    expect(resolveSwipeDirection(15, 0, 20)).toBeNull();
    expect(resolveSwipeDirection(25, 0, 20)).toBe(HexDirection.EAST);
  });
});

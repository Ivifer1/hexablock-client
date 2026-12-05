import { HexaMergeTestAPI } from '../../../_support/variants/hexa-merge/hexa-merge-test-api';

describe('MergeTile (C-003 IMergeable<T>)', () => {
  it('should_merge_equal_power_of_two_tiles_and_reject_unequal_tiles_when_try_merge_is_called', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const mergedEqual = api.tryMergeTiles(4, 4);
    const mergedHigh = api.tryMergeTiles(1024, 1024);
    const mergedUnequal = api.tryMergeTiles(2, 4);

    // Then (Assert)
    expect(mergedEqual).toBe(8);
    expect(mergedHigh).toBe(2048);
    expect(mergedUnequal).toBeUndefined();
  });

  it('should_reject_non_power_of_two_or_non_positive_values_when_creating_merge_tile', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When & Then (Act & Assert)
    expect(() => api.createTile(0)).toThrow();
    expect(() => api.createTile(-2)).toThrow();
    expect(() => api.createTile(1)).toThrow();
    expect(() => api.createTile(3)).toThrow();
    expect(() => api.createTile(6)).toThrow();
    expect(() => api.createTile(2.5)).toThrow();
  });

  it('should_throw_when_mergeWith_is_called_with_incompatible_tile', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();
    const two = api.createTile(2);
    const four = api.createTile(4);

    // When & Then (Act & Assert)
    expect(two.canMergeWith(four)).toBe(false);
    expect(() => two.mergeWith(four)).toThrow();
  });
});

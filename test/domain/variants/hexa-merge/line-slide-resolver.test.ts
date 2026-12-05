import {
  LineSlideResolverService,
  MergeTile,
} from '../../../../src/domain/variants/hexa-merge';
import { HexaMergeTestAPI } from '../../../_support/variants/hexa-merge/hexa-merge-test-api';

describe('LineSlideResolverService (FR-019, FR-020, C-003)', () => {
  it('should_slide_all_tiles_to_leading_edge_and_merge_equal_neighbors_once_per_turn', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const result = api.slideNumericLine([undefined, 2, undefined, 2, 4]);

    // Then (Assert)
    expect(result.cells).toEqual([4, 4, undefined, undefined, undefined]);
    expect(result.mergedValues).toEqual([4]);
    expect(result.moved).toBe(true);
  });

  it('should_not_chain_merge_newly_created_tile_when_line_is_2_2_4_or_2_2_2_2', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const case224 = api.slideNumericLine([2, 2, 4]);
    const case2222 = api.slideNumericLine([2, 2, 2, 2]);
    const case422 = api.slideNumericLine([4, 2, 2]);

    // Then (Assert)
    expect(case224.cells).toEqual([4, 4, undefined]);
    expect(case224.mergedValues).toEqual([4]);

    expect(case2222.cells).toEqual([4, 4, undefined, undefined]);
    expect(case2222.mergedValues).toEqual([4, 4]);

    expect(case422.cells).toEqual([4, 4, undefined]);
    expect(case422.mergedValues).toEqual([4]);
  });

  it('should_report_moved_false_when_line_is_already_compacted_with_no_merges', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const result = api.slideNumericLine([8, 4, 2, undefined]);

    // Then (Assert)
    expect(result.cells).toEqual([8, 4, 2, undefined]);
    expect(result.mergedValues).toEqual([]);
    expect(result.moved).toBe(false);
  });

  it('should_work_with_any_custom_IMergeable_type_proving_bounded_generics', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();

    // When (Act)
    const result = api.slideFakeMergeableLine([undefined, 'A', 'A', 'B']);

    // Then (Assert)
    expect(result.cells).toEqual(['A+A', 'B', undefined, undefined]);
    expect(result.mergedLabels).toEqual(['A+A']);
    expect(result.moved).toBe(true);
  });

  it('should_record_exact_from_to_tile_movements_for_slides_and_merges', () => {
    // Given (Arrange)
    const resolver = new LineSlideResolverService();
    const line = [undefined, new MergeTile(2), undefined, new MergeTile(2), new MergeTile(4)];

    // When (Act)
    const result = resolver.resolveLine(line);

    // Then (Assert)
    expect(
      result.movements.map((m) => ({
        fromIndex: m.fromIndex,
        toIndex: m.toIndex,
        value: m.item.value,
        merged: m.merged,
      })),
    ).toEqual([
      { fromIndex: 1, toIndex: 0, value: 2, merged: true },
      { fromIndex: 3, toIndex: 0, value: 2, merged: true },
      { fromIndex: 4, toIndex: 1, value: 4, merged: false },
    ]);
  });
});

import { MergeTile } from '../../../../src/domain/variants/hexa-merge';

export class MergeLineMother {
  public static tiles(values: readonly (number | undefined)[]) {
    return values.map((value) => value === undefined ? undefined : new MergeTile(value));
  }
}

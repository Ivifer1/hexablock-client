import { MergeTile } from '../../../../src/domain/variants/hexa-merge';

export class MergeTileMother {
  public static pair(first: number, second: number) {
    return { first: new MergeTile(first), second: new MergeTile(second) };
  }
  public static valueToCreate(value: number): number { return value; }
}


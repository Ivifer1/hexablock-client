import type { IUseCase } from '../../../src/application/ports';
export class StandardPipelineMother {
  public static doubling() {
    const inner: IUseCase<number, number> = { execute: async (value) => value * 2 };
    return { inner, request: 21 };
  }
  public static failing() {
    const inner: IUseCase<void, void> = { execute: async () => { throw new Error('boom'); } };
    return { inner, request: undefined };
  }
}

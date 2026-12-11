import { LocalLevelSourcesMother } from './local-level-sources.mother';
type Example = ReturnType<typeof LocalLevelSourcesMother.fit | typeof LocalLevelSourcesMother.sort>;
export class LocalLevelSourcesTestAPI {
  private example!: Example;
  private total?: number;
  private levelNumber?: number;
  public static create(): LocalLevelSourcesTestAPI { return new LocalLevelSourcesTestAPI(); }
  public givenSource(example: Example): this { this.example = example; return this; }
  public whenLoading(): this {
    this.total = this.example.source.getTotalLevels();
    this.levelNumber = this.example.source.loadLevel(this.example.levelNumber).levelNumber;
    return this;
  }
  public thenFitCatalogIsAvailable(): this { expect(this.total).toBe(15); expect(this.levelNumber).toBe(3); return this; }
  public thenSortCatalogIsAvailable(): this { expect(this.total).toBe(10); expect(this.levelNumber).toBe(2); return this; }
}

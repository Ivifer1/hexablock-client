import { LoadVariantLevelsUseCase, type LoadVariantLevelsResponse } from '../../../src/application/use-cases/load-variant-levels.use-case';
import { LoadVariantLevelsMother, type LevelExample } from './load-variant-levels.mother';

export class LoadVariantLevelsTestAPI {
  private example!: LevelExample;
  private useCase!: LoadVariantLevelsUseCase<{ readonly levelNumber: number }>;
  private response?: LoadVariantLevelsResponse<{ readonly levelNumber: number }>;
  public static create(): LoadVariantLevelsTestAPI { return new LoadVariantLevelsTestAPI(); }
  public givenSources(example: LevelExample): this {
    this.example = example;
    this.useCase = new LoadVariantLevelsUseCase({
      primary: example.primaryFails ? LoadVariantLevelsMother.unavailableSource() : LoadVariantLevelsMother.source(example),
      fallback: example.primaryFails ? LoadVariantLevelsMother.source(example) : undefined,
    });
    return this;
  }
  public async whenLoading(): Promise<this> {
    this.response = await this.useCase.execute({ gameId: this.example.gameId, levelNumber: this.example.levelNumber });
    return this;
  }
  public thenFitLoadsFromPrimary(): this {
    expect(this.response).toEqual({ gameId: 'fit', totalLevels: 15, level: { levelNumber: 3 }, source: 'primary' });
    return this;
  }
  public thenSortLoadsFromFallback(): this {
    expect(this.response).toEqual({ gameId: 'sort', totalLevels: 10, level: { levelNumber: 2 }, source: 'fallback' });
    return this;
  }
}

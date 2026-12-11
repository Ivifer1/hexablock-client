import type { GameId } from '../../../src/application/dtos';
import type { IVariantLevelSource } from '../../../src/application/ports';

export interface LevelExample {
  readonly gameId: GameId;
  readonly levelNumber: number;
  readonly total: number;
  readonly primaryFails: boolean;
}
export class LoadVariantLevelsMother {
  public static onlineFit(): LevelExample { return { gameId: 'fit', levelNumber: 3, total: 15, primaryFails: false }; }
  public static unavailableSort(): LevelExample { return { gameId: 'sort', levelNumber: 2, total: 10, primaryFails: true }; }
  public static source(example: LevelExample): IVariantLevelSource<{ readonly levelNumber: number }> {
    return {
      loadLevel: async (levelNumber) => ({ levelNumber }),
      getTotalLevels: async () => example.total,
    };
  }
  public static unavailableSource(): IVariantLevelSource<{ readonly levelNumber: number }> {
    return {
      loadLevel: async () => { throw new Error('HTTP 503'); },
      getTotalLevels: async () => { throw new Error('HTTP 503'); },
    };
  }
}

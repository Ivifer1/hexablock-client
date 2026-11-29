import type { GameModeDescriptor } from '../../application/modes';
import type { ILevelCatalogProvider, LevelCatalogResult } from '../../application/ports';
import type { LevelSelectionItemDTO } from '../../application/value-objects';

export class DefaultLevelCatalogProvider implements ILevelCatalogProvider {
  public constructor(
    private readonly fixtures: Readonly<Record<string, readonly LevelSelectionItemDTO[]>> = {},
    private readonly isOffline = false,
  ) {}

  public loadLevels(descriptor: GameModeDescriptor): LevelCatalogResult {
    if (Object.prototype.hasOwnProperty.call(this.fixtures, descriptor.id)) {
      return {
        ok: true,
        levels: this.fixtures[descriptor.id],
        isOffline: this.isOffline,
      };
    }

    const total = Math.max(0, descriptor.totalLevels ?? 0);
    const levels: LevelSelectionItemDTO[] = [];

    for (let index = 1; index <= total; index += 1) {
      levels.push({
        levelNumber: index,
        status: index === 1 ? 'AVAILABLE' : 'LOCKED',
        stars: 0,
        bestScore: null,
      });
    }

    return {
      ok: true,
      levels,
      isOffline: this.isOffline,
    };
  }
}

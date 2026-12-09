import type { IVariantLevelSource } from '../../application/ports';
import {
  HEXA_SORT_LEVELS,
  findHexaSortLevel,
  type HexaSortLevelConfig,
} from '../../domain/variants/hexa-sort';

/**
 * LocalSortLevelSource (Offline / Default Adapter for IVariantLevelSource)
 */
export class LocalSortLevelSource implements IVariantLevelSource<HexaSortLevelConfig> {
  public loadLevel(levelNumber: number): HexaSortLevelConfig {
    return findHexaSortLevel(levelNumber);
  }

  public getTotalLevels(): number {
    return HEXA_SORT_LEVELS.length;
  }
}

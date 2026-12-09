import type { IVariantLevelSource } from '../../application/ports';
import {
  HEXA_FIT_LEVELS,
  findHexaFitLevel,
  type HexaFitLevelConfig,
} from '../../domain/variants/hexa-fit';

/**
 * LocalFitLevelSource (Offline / Default Adapter for IVariantLevelSource)
 */
export class LocalFitLevelSource implements IVariantLevelSource<HexaFitLevelConfig> {
  public loadLevel(levelNumber: number): HexaFitLevelConfig {
    return findHexaFitLevel(levelNumber);
  }

  public getTotalLevels(): number {
    return HEXA_FIT_LEVELS.length;
  }
}

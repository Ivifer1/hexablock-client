import type { GameModeDescriptor } from '../modes';
import type { LevelSelectionItemDTO } from '../value-objects';

export type LevelCatalogResult =
  | {
      readonly ok: true;
      readonly levels: readonly LevelSelectionItemDTO[];
      readonly isOffline: boolean;
    }
  | {
      readonly ok: false;
    };

export interface ILevelCatalogProvider {
  loadLevels(descriptor: GameModeDescriptor): LevelCatalogResult | Promise<LevelCatalogResult>;
}

import type { GameId } from '../dtos';

export interface IHomeSelectionPreference {
  load(): GameId | null;
  save(modeId: GameId): void;
}

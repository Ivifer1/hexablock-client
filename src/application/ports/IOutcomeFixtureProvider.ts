import type { DefeatViewDTO, GameId, VictoryViewDTO } from '../value-objects';

export interface IOutcomeFixtureProvider {
  getVictorySample(gameId: GameId): VictoryViewDTO | null;
  getDefeatSample(gameId: GameId): DefeatViewDTO | null;
}

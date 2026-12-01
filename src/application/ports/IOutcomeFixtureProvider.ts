import type { DefeatViewDTO, GameId, VictoryViewDTO } from '../dtos';

export interface IOutcomeFixtureProvider {
  getVictorySample(gameId: GameId): VictoryViewDTO | null;
  getDefeatSample(gameId: GameId): DefeatViewDTO | null;
}

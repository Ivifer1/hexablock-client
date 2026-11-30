import type { IOutcomeFixtureProvider } from '../../application/ports';
import type {
  DefeatViewDTO,
  GameId,
  VictoryViewDTO,
} from '../../application/value-objects';

export interface OutcomeFixtureCatalog {
  readonly victoryByGame: Readonly<Record<string, VictoryViewDTO>>;
  readonly defeatByGame: Readonly<Record<string, DefeatViewDTO>>;
}

export class DefaultOutcomeFixtureProvider implements IOutcomeFixtureProvider {
  public constructor(
    private readonly catalog: OutcomeFixtureCatalog = {
      victoryByGame: {},
      defeatByGame: {},
    },
  ) {}

  public getVictorySample(gameId: GameId): VictoryViewDTO | null {
    return this.catalog.victoryByGame[gameId] ?? null;
  }

  public getDefeatSample(gameId: GameId): DefeatViewDTO | null {
    return this.catalog.defeatByGame[gameId] ?? null;
  }
}

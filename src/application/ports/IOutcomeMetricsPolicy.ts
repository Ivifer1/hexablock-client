import type {
  DefeatViewDTO,
  GameId,
  I18nKeyDTO,
  OutcomeStatDTO,
  VictoryViewDTO,
} from '../value-objects';

export interface VictoryMetricsEvaluation {
  readonly secondaryStats: readonly OutcomeStatDTO[];
  readonly newBestDelta?: number | null;
}

export interface DefeatMetricsEvaluation {
  readonly secondaryStats: readonly OutcomeStatDTO[];
  readonly remainingGoalsLabel?: I18nKeyDTO | null;
  readonly tipMessage?: I18nKeyDTO | null;
  readonly showsGridSummary?: boolean;
}

/**
 * Strategy port (OCP) that computes outcome metrics and contextual feedback
 * for a game mode without branching on concrete variants inside presenters or views.
 */
export interface IOutcomeMetricsPolicy {
  evaluateVictory(view: VictoryViewDTO): VictoryMetricsEvaluation;
  evaluateDefeat(view: DefeatViewDTO): DefeatMetricsEvaluation;
}

/**
 * Resolves the registered metrics strategy for any game mode id,
 * always returning a valid policy (fallback strategy if none is explicitly registered).
 */
export interface IOutcomeMetricsPolicyRegistry {
  resolve(gameId: GameId): IOutcomeMetricsPolicy;
}

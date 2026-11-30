import type {
  IOutcomeMetricsPolicy,
  IOutcomeMetricsPolicyRegistry,
} from '../../application/ports';
import type { GameId } from '../../application/value-objects';
import { DefaultOutcomeMetricsPolicy } from './OutcomeMetricsPolicies';

/**
 * OCP registry mapping any game mode id to its metrics strategy.
 * Adding new modes only registers new policy instances without editing existing classes.
 */
export class OutcomeMetricsPolicyRegistry implements IOutcomeMetricsPolicyRegistry {
  private readonly policies: Map<GameId, IOutcomeMetricsPolicy>;

  public constructor(
    entries: Readonly<Record<string, IOutcomeMetricsPolicy>> = {},
    private readonly fallback: IOutcomeMetricsPolicy = new DefaultOutcomeMetricsPolicy(),
  ) {
    this.policies = new Map(Object.entries(entries));
  }

  public register(gameId: GameId, policy: IOutcomeMetricsPolicy): void {
    this.policies.set(gameId, policy);
  }

  public resolve(gameId: GameId): IOutcomeMetricsPolicy {
    return this.policies.get(gameId) ?? this.fallback;
  }
}

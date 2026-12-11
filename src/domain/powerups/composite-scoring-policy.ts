import type { BaseGameState } from '../rules/game-state';
import type {
  IScoringPolicy,
  ScoreResult,
  TurnScoreContext,
} from '../rules/iscoring-policy';
import type { IScoringModifier, ScoringModifierDelta } from './iscoring-modifier';

interface ScoreAccumulator {
  chips: number;
  multiplier: number;
  readonly breakdown: Record<string, number>;
}

function applyDelta(
  acc: ScoreAccumulator,
  modifierId: string,
  delta: ScoringModifierDelta,
): void {
  if (delta.additivePoints) {
    acc.chips += delta.additivePoints;
    acc.breakdown[`mod:${modifierId}:chips`] = delta.additivePoints;
  }
  if (delta.additiveMultiplier) {
    acc.multiplier = Number((acc.multiplier + delta.additiveMultiplier).toFixed(2));
    acc.breakdown[`mod:${modifierId}:mult`] = delta.additiveMultiplier;
  }
  if (delta.multiplicativeMultiplier) {
    acc.multiplier = Number(
      (acc.multiplier * delta.multiplicativeMultiplier).toFixed(2),
    );
    acc.breakdown[`mod:${modifierId}:xmult`] = delta.multiplicativeMultiplier;
  }
}

/**
 * CompositeScoringPolicy<TState> (GoF Decorator)
 *
 * Wraps any variant's base IScoringPolicy and applies an ordered chain of
 * IScoringModifier instances using the `baseChips * multiplier` scoring model.
 */
export class CompositeScoringPolicy<TState extends BaseGameState<unknown>>
  implements IScoringPolicy<TState>
{
  public constructor(
    private readonly basePolicy: IScoringPolicy<TState>,
    private readonly modifiersProvider: (
      state: TState,
    ) => readonly IScoringModifier<TState>[],
  ) {}

  public calculateTurnScore(context: TurnScoreContext<TState>): ScoreResult {
    const base = this.basePolicy.calculateTurnScore(context);
    const hasScore = base.pointsEarned > 0 || (base.breakdown.baseChips ?? 0) > 0;
    const modifiers = hasScore ? this.modifiersProvider(context.afterState) : [];
    if (modifiers.length === 0) {
      return base;
    }

    const acc: ScoreAccumulator = {
      chips: base.breakdown.baseChips ?? base.pointsEarned,
      multiplier: base.multiplier > 0 ? base.multiplier : 1,
      breakdown: { ...base.breakdown },
    };

    for (const modifier of modifiers) {
      const currentPoints = Math.round(acc.chips * acc.multiplier);
      const snapshot: ScoreResult = {
        pointsEarned: currentPoints,
        newTotalScore: context.beforeState.score + currentPoints,
        multiplier: acc.multiplier,
        breakdown: acc.breakdown,
      };
      const delta = modifier.evaluate(context, snapshot);
      if (delta) {
        applyDelta(acc, modifier.id, delta);
      }
    }

    const pointsEarned = Math.round(acc.chips * acc.multiplier);
    acc.breakdown.finalChips = acc.chips;
    acc.breakdown.finalMult = acc.multiplier;

    return Object.freeze({
      pointsEarned,
      newTotalScore: context.beforeState.score + pointsEarned,
      multiplier: acc.multiplier,
      breakdown: Object.freeze(acc.breakdown),
    });
  }
}

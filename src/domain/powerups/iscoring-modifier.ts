import type { BaseGameState } from '../rules/game-state';
import type { ScoreResult, TurnScoreContext } from '../rules/iscoring-policy';

export interface ScoringModifierDelta {
  readonly additivePoints?: number;
  readonly additiveMultiplier?: number;
  readonly multiplicativeMultiplier?: number;
  readonly label?: string;
}

export interface ScoringModifierTrace {
  readonly modifierId: string;
  readonly label: string;
  readonly additivePoints: number;
  readonly additiveMultiplier: number;
  readonly multiplicativeMultiplier: number;
}

/**
 * IScoringModifier<TState> (GoF Decorator / Chain of Responsibility)
 *
 * Variant-agnostic passive modifier (e.g. Roguelike Relics, score boosters)
 * that inspects a turn transition and augments base points or multiplier.
 */
export interface IScoringModifier<TState extends BaseGameState<unknown>> {
  readonly id: string;
  evaluate(
    context: TurnScoreContext<TState>,
    current: ScoreResult,
  ): ScoringModifierDelta | null;
}

import { CompositeScoringPolicy } from '../../powerups';
import type {
  IScoringPolicy,
  ScoreResult,
  TurnScoreContext,
} from '../../rules/iscoring-policy';
import {
  HEXA_RELIC_EVENT_TYPES,
  type HexaRelicState,
} from './hexa-relic-types';
import { createRelicScoringModifier, findRelicById } from './relic-catalog';

/**
 * Base scoring policy for Hexa Relic.
 * Only awards points when a valid geometric pattern was played (`HAND_PLAYED`).
 */
class HexaRelicBaseScoringPolicy implements IScoringPolicy<HexaRelicState> {
  public calculateTurnScore(
    context: TurnScoreContext<HexaRelicState>,
  ): ScoreResult {
    const played = context.events.some(
      (event) => event.type === HEXA_RELIC_EVENT_TYPES.HAND_PLAYED,
    );
    const summary = context.afterState.lastHand;
    if (!played || !summary) {
      return Object.freeze({
        pointsEarned: 0,
        newTotalScore: context.beforeState.score,
        multiplier: 1,
        breakdown: Object.freeze({}),
      });
    }

    const pointsEarned = Math.round(summary.baseChips * summary.baseMult);
    return Object.freeze({
      pointsEarned,
      newTotalScore: context.beforeState.score + pointsEarned,
      multiplier: summary.baseMult,
      breakdown: Object.freeze({
        baseChips: summary.baseChips,
        baseMult: summary.baseMult,
      }),
    });
  }
}

export function createHexaRelicScoringPolicy(): IScoringPolicy<HexaRelicState> {
  const base = new HexaRelicBaseScoringPolicy();
  return new CompositeScoringPolicy<HexaRelicState>(base, (state) => {
    const modifiers = state.equippedRelicIds
      .map((id) => findRelicById(id))
      .filter((entry): entry is NonNullable<typeof entry> => entry !== undefined)
      .map((entry) => createRelicScoringModifier(entry));

    if (state.lastHand && state.lastHand.triggeredLabels.__double) {
      modifiers.push({
        id: 'double_hand',
        evaluate: () => ({ multiplicativeMultiplier: 2, label: '×2 Mano' }),
      });
    }
    return modifiers;
  });
}

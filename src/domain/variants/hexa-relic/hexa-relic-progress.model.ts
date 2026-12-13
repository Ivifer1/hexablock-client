import type { IProgressModel } from '../../rules/iprogress-model';
import type { HexaRelicState } from './hexa-relic-types';

/**
 * HexaRelicProgressModel (GoF Strategy implementing IProgressModel)
 *
 * Roguelike run progress model: tracks cumulative run score across blinds,
 * reports round completion when the current blind target is cleared, and
 * emits no star rating.
 */
export class HexaRelicProgressModel implements IProgressModel<HexaRelicState> {
  public extractScore(state: HexaRelicState): number {
    return state.score;
  }

  public isGoalCompleted(state: HexaRelicState): boolean {
    return state.phase === 'SHOP' || state.roundScore >= state.blind.targetScore;
  }

  public calculateStars(): undefined {
    return undefined;
  }
}

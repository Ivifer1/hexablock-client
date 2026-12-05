import type { IScoringPolicy, ScoreResult, TurnScoreContext } from '../../rules/iscoring-policy';
import type { ICoord } from '../../topology/icoord';
import type { MergeState } from './hexa-merge-types';

/**
 * HexaMergeScoringPolicy<TCoord, TDirection> (GoF Strategy implementing IScoringPolicy)
 *
 * Computes turn points as the exact sum of the values produced by merges
 * in that turn (FR-022).
 */
export class HexaMergeScoringPolicy<TCoord extends ICoord, TDirection>
  implements IScoringPolicy<MergeState<TCoord, TDirection>>
{
  public calculateTurnScore(
    context: TurnScoreContext<MergeState<TCoord, TDirection>>,
  ): ScoreResult {
    const pointsEarned = context.afterState.lastTurnMergeScore;
    const newTotalScore = context.beforeState.score + pointsEarned;

    return Object.freeze({
      pointsEarned,
      newTotalScore,
      multiplier: 1,
      breakdown: Object.freeze({
        merges: pointsEarned,
      }),
    });
  }
}

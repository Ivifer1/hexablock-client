import type { IProgressModel } from '../../rules/iprogress-model';
import type { ICoord } from '../../topology/icoord';
import type { MergeState } from './hexa-merge-types';

/**
 * HexaMergeProgressModel<TCoord, TDirection> (GoF Strategy implementing IProgressModel)
 *
 * Endless best-score progress model for Hexa Merge (FR-024):
 * tracks cumulative score with no level victory condition or star rating.
 */
export class HexaMergeProgressModel<TCoord extends ICoord, TDirection>
  implements IProgressModel<MergeState<TCoord, TDirection>>
{
  public extractScore(state: MergeState<TCoord, TDirection>): number {
    return state.score;
  }

  public isGoalCompleted(): boolean {
    return false;
  }

  public calculateStars(): undefined {
    return undefined;
  }
}

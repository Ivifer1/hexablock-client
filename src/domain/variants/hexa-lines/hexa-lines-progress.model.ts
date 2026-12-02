import type { IProgressModel } from '../../rules/iprogress-model';
import type { ICoord } from '../../topology/icoord';
import type { LinesState } from './hexa-lines-types';

/**
 * LinesProgressModel<TCoord, TDirection> (GoF Strategy implementing IProgressModel)
 *
 * Endless best-score progress model for Lines variants (FR-024):
 * tracks cumulative score with no level victory condition or star rating.
 */
export class LinesProgressModel<TCoord extends ICoord, TDirection>
  implements IProgressModel<LinesState<TCoord, TDirection>>
{
  public extractScore(state: LinesState<TCoord, TDirection>): number {
    return state.score;
  }

  public isGoalCompleted(): boolean {
    return false;
  }

  public calculateStars(): undefined {
    return undefined;
  }
}

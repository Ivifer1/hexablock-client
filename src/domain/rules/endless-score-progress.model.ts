import type { BaseGameState } from './game-state';
import type { IProgressModel } from './iprogress-model';

/**
 * EndlessScoreProgressModel<TState> (GoF Strategy implementing IProgressModel)
 *
 * Reusable progress model for endless high-score variants (e.g., Hexa Lines,
 * Hexa Merge): extracts the cumulative score with no level goal completion or
 * star rating, avoiding per-variant duplicate classes.
 */
export class EndlessScoreProgressModel<TState extends BaseGameState<unknown>>
  implements IProgressModel<TState>
{
  public extractScore(state: TState): number {
    return state.score;
  }

  public isGoalCompleted(_state?: TState): boolean {
    return false;
  }

  public calculateStars(_state?: TState): undefined {
    return undefined;
  }
}

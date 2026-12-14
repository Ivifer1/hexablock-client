import type { BaseGameState } from './game-state';
import { GameStatus } from './game-status';
import type { IProgressModel } from './iprogress-model';

export interface LevelCompletionProgressOptions<TState extends BaseGameState<unknown>> {
  readonly isGoalCompleted?: (state: TState) => boolean;
  readonly calculateStars?: (state: TState) => number | undefined;
}

/**
 * LevelCompletionProgressModel<TState> (GoF Strategy implementing IProgressModel)
 *
 * Reusable progress model for goal- or level-based variants (e.g., Hexa Fit,
 * Hexa Sort, Hexa Relic). Defaults to completing when `status === GameStatus.WON`
 * with no star rating, while allowing optional goal-completion and star-rating
 * strategies to be composed without duplicating boilerplate per variant.
 */
export class LevelCompletionProgressModel<TState extends BaseGameState<unknown>>
  implements IProgressModel<TState>
{
  private readonly goalPredicate: (state: TState) => boolean;
  private readonly starEvaluator?: (state: TState) => number | undefined;

  public constructor(options: LevelCompletionProgressOptions<TState> = {}) {
    this.goalPredicate =
      options.isGoalCompleted ?? ((state: TState) => state.status === GameStatus.WON);
    this.starEvaluator = options.calculateStars;
  }

  public extractScore(state: TState): number {
    return state.score;
  }

  public isGoalCompleted(state: TState): boolean {
    return this.goalPredicate(state);
  }

  public calculateStars(state: TState): number | undefined {
    if (!this.isGoalCompleted(state) || !this.starEvaluator) {
      return undefined;
    }
    return this.starEvaluator(state);
  }
}

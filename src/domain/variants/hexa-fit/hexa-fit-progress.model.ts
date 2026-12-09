import { GameStatus } from '../../rules/game-status';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { ICoord } from '../../topology/icoord';
import { evaluateFitStars } from './hexa-fit-scoring.policy';
import type { FitState } from './hexa-fit-types';

/**
 * HexaFitProgressModel (GoF Strategy implementing IProgressModel)
 *
 * Derives level completion, score, and 1..3 star rating from FitState
 * without any variant conditionals in the engine or application layer (FR-012, C-001).
 */
export class HexaFitProgressModel<TCoord extends ICoord, TDirection>
  implements IProgressModel<FitState<TCoord, TDirection>>
{
  public extractScore(state: FitState<TCoord, TDirection>): number {
    return state.score;
  }

  public isGoalCompleted(state: FitState<TCoord, TDirection>): boolean {
    return state.status === GameStatus.WON;
  }

  public calculateStars(state: FitState<TCoord, TDirection>): number | undefined {
    if (!this.isGoalCompleted(state)) {
      return undefined;
    }
    return evaluateFitStars(state.starThresholds, state.moveCount, state.elapsedSeconds);
  }
}

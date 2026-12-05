import { GameStatus } from '../../rules/game-status';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { ICoord } from '../../topology/icoord';
import type { SortState } from './hexa-sort-types';

/**
 * HexaSortProgressModel (GoF Strategy implementing IProgressModel)
 *
 * Tracks score and level-goal completion for Hexa Sort.
 * Per screen spec 05-seleccion-niveles.md, Hexa Sort does not award stars.
 */
export class HexaSortProgressModel<TCoord extends ICoord, TDirection>
  implements IProgressModel<SortState<TCoord, TDirection>>
{
  public extractScore(state: SortState<TCoord, TDirection>): number {
    return state.score;
  }

  public isGoalCompleted(state: SortState<TCoord, TDirection>): boolean {
    return state.status === GameStatus.WON || state.goalsCompleted >= state.goalTarget;
  }

  public calculateStars(_state: SortState<TCoord, TDirection>): number | undefined {
    return undefined;
  }
}

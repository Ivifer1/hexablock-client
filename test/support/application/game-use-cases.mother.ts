import { GameStatus } from '../../../src/domain/rules/game-status';
import { GameStateMother } from '../../_support/engine/game-state-mother';
import { RandomMother } from '../../_support/random/random-mother';

export class GameUseCasesMother {
  public static readyToStart() {
    return { initialState: GameStateMother.freshArena(), seed: RandomMother.PRIMARY_SEED };
  }
  public static finishedInitialState() {
    const example = this.readyToStart();
    return { ...example, initialState: Object.freeze({ ...example.initialState, status: GameStatus.WON }) };
  }
  public static validMove() { return GameStateMother.moveAt(0, 0, 'piece-1', 20); }
  public static outsideMove() { return GameStateMother.moveAt(99, 99, 'outside', 10); }
  public static failingMove() { return GameStateMother.moveAt(0, 0, 'broken', 10); }
  public static openingMove() { return GameStateMother.moveAt(0, 0, 'opening', 15); }
}

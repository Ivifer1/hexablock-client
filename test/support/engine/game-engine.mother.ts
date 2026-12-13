import { GameStateMother } from '../../_support/engine/game-state-mother';

/** Fresh examples for engine stories; shared legacy examples remain unchanged. */
export class GameEngineMother {
  public static freshGame() {
    return GameStateMother.freshArena();
  }
  public static gameReadyForCombo() {
    return GameStateMother.arenaReadyForCombo();
  }
  public static gameAboutToWin() {
    return GameStateMother.nearlyWonArena(40, 50);
  }
  public static gameWithOneEmptyCell() {
    return GameStateMother.oneCellRemainingArena();
  }
  public static openingMove(points = 10) {
    return GameStateMother.moveAt(0, 0, 'opening', points);
  }
  public static nextMove(points = 15) {
    return GameStateMother.moveAt(1, 0, 'next', points);
  }
  public static outsideMove() {
    return GameStateMother.moveAt(99, 99, 'outside', 10);
  }
  public static comboMove() {
    return GameStateMother.moveAt(0, 1, 'combo', 10);
  }
}

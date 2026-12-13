import { GameStateMother } from '../../_support/engine/game-state-mother';
export class AopMother {
  public static initialGame() { return GameStateMother.freshArena(); }
  public static scoringMove(score: number) { return GameStateMother.moveAt(0, 0, 'tile-1', score); }
  public static failingMove() { return GameStateMother.moveAt(0, 0, 'boom', 10); }
  public static rejectedMove() { return GameStateMother.moveAt(99, 99, 'outside', 10); }
  public static pipelineMove() { return GameStateMother.moveAt(0, 0, 'combo-piece', 30); }
}

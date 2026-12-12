import { createRandomSnapshot, MoveRecord } from '../../../src/domain/engine';
import type { ScoreResult } from '../../../src/domain/rules/iscoring-policy';
import type { FakeGameState, FakeMove } from '../../_support/fake-game-state';
import { GameStateMother } from '../../_support/engine/game-state-mother';

const ZERO_SCORE_RESULT: ScoreResult = Object.freeze({
  pointsEarned: 0,
  newTotalScore: 0,
  multiplier: 1,
  breakdown: Object.freeze({}),
});

export class MoveHistoryMother {
  public static moveRecord(
    label: string,
    randomBefore?: number,
    randomAfter?: number,
  ): MoveRecord<FakeMove, FakeGameState> {
    return MoveRecord.create<FakeMove, FakeGameState>({
      move: GameStateMother.moveAt(0, 0, label, 10),
      beforeState: GameStateMother.freshArena(),
      afterState: GameStateMother.freshArena(),
      events: [],
      scoreResult: ZERO_SCORE_RESULT,
      randomBefore: randomBefore === undefined ? undefined : createRandomSnapshot(randomBefore),
      randomAfter: randomAfter === undefined ? undefined : createRandomSnapshot(randomAfter),
    });
  }
}

import type { IRandom } from '../../../src/domain/random/irandom';
import type { GameStatus } from '../../../src/domain/rules/game-status';
import type { IGameRules } from '../../../src/domain/rules/igame-rules';
import type { ResolutionResult } from '../../../src/domain/rules/resolution-result';
import type { FakeCell } from '../fake-cell';
import { FakeGameRules } from '../fake-game-rules';
import type { FakeGameState, FakeMove } from '../fake-game-state';

/**
 * SeededFakeGameRules (Layer 3 Test Double)
 *
 * Decorates FakeGameRules with deterministic IRandom consumption during applyMove
 * so engine tests can verify anti-cheat PRNG snapshot/restore on Undo/Redo (UC-003)
 * and atomic rollback when the random source fails mid-turn (UC-002 E1).
 */
export class SeededFakeGameRules
  implements IGameRules<FakeCell, FakeMove, FakeGameState>
{
  private readonly inner = new FakeGameRules();
  private readonly random: IRandom;
  private failOnNextApply = false;

  public constructor(random: IRandom) {
    this.random = random;
  }

  public armRandomFailureOnNextMove(): void {
    this.failOnNextApply = true;
  }

  public isValidMove(state: FakeGameState, move: FakeMove): boolean {
    return this.inner.isValidMove(state, move);
  }

  public applyMove(state: FakeGameState, move: FakeMove): FakeGameState {
    const applied = this.inner.applyMove(state, move);
    const drawnRoll = this.random.nextInt(1, 1000);

    if (this.failOnNextApply) {
      this.failOnNextApply = false;
      throw new Error('Random source unavailable during turn execution');
    }

    return Object.freeze({
      ...applied,
      extraFlag: `roll:${drawnRoll}`,
    });
  }

  public resolve(state: FakeGameState): ResolutionResult<FakeGameState> {
    return this.inner.resolve(state);
  }

  public evaluateStatus(state: FakeGameState): GameStatus {
    return this.inner.evaluateStatus(state);
  }

  public hasValidMoves(state: FakeGameState): boolean {
    return this.inner.hasValidMoves(state);
  }
}

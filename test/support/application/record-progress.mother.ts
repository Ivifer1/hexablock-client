import { GameProgress } from '../../../src/domain/progress';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { RecordProgressRequest } from '../../../src/application/use-cases/record-progress.use-case';

export interface ProgressExample {
  readonly request: RecordProgressRequest;
  readonly existing?: GameProgress;
  readonly saveFails?: boolean;
}
export class RecordProgressMother {
  public static victory(): ProgressExample {
    return { request: { variantId: 'mode-alpha', score: 250, level: 1, stars: 3, status: GameStatus.WON } };
  }
  public static weakerVictory(): ProgressExample {
    return {
      request: { ...this.victory().request, score: 300, stars: 2 },
      existing: GameProgress.initial('mode-alpha').withHighScore(500).withCompletedLevel(1, 3),
    };
  }
  public static defeat(): ProgressExample {
    return {
      request: { variantId: 'mode-beta', score: 120, level: 2, status: GameStatus.LOST },
      existing: GameProgress.initial('mode-beta').withHighScore(100),
    };
  }
  public static unavailableRepository(): ProgressExample {
    return {
      request: { variantId: 'mode-gamma', score: 400, status: GameStatus.WON },
      existing: GameProgress.initial('mode-gamma').withHighScore(100), saveFails: true,
    };
  }
  public static activeGame(): ProgressExample {
    return { request: { variantId: 'mode-alpha', score: 50, status: GameStatus.PLAYING } };
  }
}

import { GameProgress } from '../../../src/domain/progress';

export class GameProgressMother {
  public static freshProgress(): GameProgress {
    return GameProgress.initial('hexa-fit');
  }

  public static progressWithBestScore(score: number): GameProgress {
    return this.freshProgress().withHighScore(score);
  }

  public static progressWithCompletedLevel(level: number, stars: number): GameProgress {
    return this.freshProgress().withCompletedLevel(level, stars);
  }

  public static progressWithScoreAndCompletedLevel(
    score: number,
    level: number,
    stars: number,
  ): GameProgress {
    return this.progressWithBestScore(score).withCompletedLevel(level, stars);
  }
}

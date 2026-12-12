import type { GameProgress } from '../../../src/domain/progress';
import { GameProgressMother } from './game-progress.mother';

export class GameProgressTestAPI {
  private progress!: GameProgress;
  private scoreCandidate = 0;
  private preparedLevelResults: { level: number; stars: number }[] = [];
  private error?: unknown;

  public static create(): GameProgressTestAPI {
    return new GameProgressTestAPI();
  }

  public givenNewProgress(): this {
    this.progress = GameProgressMother.freshProgress();
    return this;
  }

  public givenBestScore(score: number): this {
    this.progress = GameProgressMother.progressWithBestScore(score);
    return this;
  }

  public givenCompletedLevel(level: number, stars: number): this {
    this.progress = GameProgressMother.progressWithCompletedLevel(level, stars);
    return this;
  }

  public givenScoreAndCompletedLevel(score: number, level: number, stars: number): this {
    this.progress = GameProgressMother.progressWithScoreAndCompletedLevel(score, level, stars);
    return this;
  }

  public givenScoreCandidate(score: number): this {
    this.scoreCandidate = score;
    return this;
  }

  public givenLevelResult(level: number, stars: number): this {
    this.preparedLevelResults = [{ level, stars }];
    return this;
  }

  public givenPreparedLevelResults(results: readonly { level: number; stars: number }[]): this {
    this.preparedLevelResults = results.map((result) => ({ ...result }));
    return this;
  }

  public givenPreparedProgressResults(
    score: number,
    results: readonly { level: number; stars: number }[],
  ): this {
    this.scoreCandidate = score;
    this.givenPreparedLevelResults(results);
    return this;
  }

  public whenSavingBestScore(): this {
    this.capture(() => { this.progress = this.progress.withHighScore(this.scoreCandidate); });
    return this;
  }

  public whenProgressIsRead(): this {
    return this;
  }

  public whenSavingLevelResult(): this {
    this.capture(() => {
      const result = this.preparedLevelResults[0];
      if (result) {
        this.progress = this.progress.withCompletedLevel(result.level, result.stars);
      }
    });
    return this;
  }

  public whenSavingPreparedLevelResults(): this {
    this.capture(() => {
      for (const result of this.preparedLevelResults) {
        this.progress = this.progress.withCompletedLevel(result.level, result.stars);
      }
    });
    return this;
  }

  public whenSavingPreparedProgressResults(): this {
    this.capture(() => {
      this.progress = this.progress.withHighScore(this.scoreCandidate);
      for (const result of this.preparedLevelResults) {
        this.progress = this.progress.withCompletedLevel(result.level, result.stars);
      }
    });
    return this;
  }

  public thenBestScoreIs(score: number): this {
    expect(this.progress.bestScore).toBe(score);
    return this;
  }

  public thenCompletedLevelsAre(levels: readonly number[]): this {
    expect(this.progress.completedLevels).toEqual(levels);
    return this;
  }

  public thenCompletedLevelCountIs(count: number): this {
    expect(this.progress.completedCount).toBe(count);
    return this;
  }

  public thenLevelHasStars(level: number, stars: number): this {
    expect(this.progress.starsFor(level)).toBe(stars);
    return this;
  }

  public thenLevelIsNotCompleted(level: number): this {
    expect(this.progress.hasCompleted(level)).toBe(false);
    return this;
  }

  public thenInputIsRejected(): this {
    expect(this.error).toBeInstanceOf(Error);
    return this;
  }

  private capture(operation: () => void): void {
    this.error = undefined;
    try {
      operation();
    } catch (error) {
      this.error = error;
    }
  }
}

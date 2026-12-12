import { RecordProgressUseCase, type RecordProgressResponse } from '../../../src/application/use-cases/record-progress.use-case';
import { InMemoryProgressRepository } from '../../_support/application/in-memory-progress-repository';
import type { ProgressExample } from './record-progress.mother';

export class RecordProgressTestAPI {
  private readonly repository = new InMemoryProgressRepository();
  private example!: ProgressExample;
  private response?: RecordProgressResponse;
  private error?: unknown;
  public static create(): RecordProgressTestAPI { return new RecordProgressTestAPI(); }
  public givenResult(example: ProgressExample): this {
    this.example = example;
    if (example.existing) this.repository.seed(example.existing);
    if (example.saveFails) this.repository.armSaveFailure();
    return this;
  }
  public async whenRecording(): Promise<this> {
    try { this.response = await new RecordProgressUseCase(this.repository).execute(this.example.request); }
    catch (error) { this.error = error; }
    return this;
  }
  public thenVictorySavesScoreAndStars(): this {
    expect(this.error).toBeUndefined();
    expect(this.response).toMatchObject({ isNewRecord: true, saved: true,
      progress: { bestScore: 250, completedCount: 1, starsByLevel: { 1: 3 } } });
    expect(this.repository.getStored('mode-alpha')?.bestScore).toBe(250);
    expect(this.repository.getStored('mode-alpha')?.hasCompleted(1)).toBe(true);
    return this;
  }
  public thenExistingMaximaArePreservedWithoutWrites(): this {
    expect(this.response).toMatchObject({ isNewRecord: false, saved: false,
      progress: { bestScore: 500, starsByLevel: { 1: 3 } } });
    expect(this.repository.saveCount).toBe(0);
    expect(this.repository.getStored('mode-alpha')?.bestScore).toBe(500);
    expect(this.repository.getStored('mode-alpha')?.toStarsRecord()).toEqual({ 1: 3 });
    return this;
  }
  public thenDefeatImprovesScoreWithoutCompletingLevel(): this {
    expect(this.response).toMatchObject({ isNewRecord: true, saved: true,
      progress: { bestScore: 120, completedCount: 0 } });
    expect(this.repository.getStored('mode-beta')?.hasCompleted(2)).toBe(false);
    expect(this.repository.getStored('mode-beta')?.bestScore).toBe(120);
    return this;
  }
  public thenStorageFailureKeepsCalculatedResult(): this {
    expect(this.response).toMatchObject({ isNewRecord: true, saved: false, progress: { bestScore: 400 } });
    expect(this.response?.persistenceError).toMatch(/unavailable/i);
    expect(this.repository.getStored('mode-gamma')?.bestScore).toBe(100);
    return this;
  }
  public thenActiveGameIsRejected(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe('Cannot record progress while game is still in progress');
    expect(this.response).toBeUndefined();
    expect(this.repository.saveCount).toBe(0);
    return this;
  }
}

import { StandardGamePipelineMother } from './standard-game-pipeline.mother';
export class StandardGamePipelineTestAPI {
  private readonly entries: string[] = [];
  private root!: ReturnType<typeof StandardGamePipelineMother.root>;
  public static create(): StandardGamePipelineTestAPI { return new StandardGamePipelineTestAPI(); }
  public givenFourClassicVariants(): this { this.root = StandardGamePipelineMother.root(this.entries); return this; }
  public async whenStartingAllVariants(): Promise<this> {
    await this.root.gamePlayController.start('lines');
    await this.root.mergeGamePlayController.start('merge');
    this.root.sortSessionController.startLevel(1);
    this.root.fitSessionController.startLevel(1);
    await new Promise((resolve) => setTimeout(resolve, 0));
    return this;
  }
  public thenEveryVariantUsesStandardAspects(): this {
    for (const operation of ['lines.start_game', 'merge.start_game', 'sort.start_game', 'fit.start_game']) {
      expect(this.entries).toContain(`${operation}:started`);
      expect(this.entries).toContain(`${operation}:duration=0ms`);
      expect(this.entries).toContain(`${operation}:completed`);
    }
    return this;
  }
}

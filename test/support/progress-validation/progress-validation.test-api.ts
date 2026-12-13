import { validateHighScore, validateLevelIndex, validateStarRating, validateVariantId } from '../../../src/domain/progress';
import { ProgressValidationMother } from './progress-validation.mother';
type Example = ReturnType<typeof ProgressValidationMother.emptyVariant | typeof ProgressValidationMother.negativeScore | typeof ProgressValidationMother.tooManyStars | typeof ProgressValidationMother.negativeStars | typeof ProgressValidationMother.zeroLevel>;
export class ProgressValidationTestAPI {
  private example!: Example;
  private error?: unknown;
  public static create(): ProgressValidationTestAPI { return new ProgressValidationTestAPI(); }
  public givenInvalidInput(example: Example): this { this.example = example; return this; }
  public givenBlankVariantIdentifier(): this { return this.givenInvalidInput(ProgressValidationMother.emptyVariant()); }
  public givenNegativeHighScore(): this { return this.givenInvalidInput(ProgressValidationMother.negativeScore()); }
  public givenStarsAboveMaximum(): this { return this.givenInvalidInput(ProgressValidationMother.tooManyStars()); }
  public givenNegativeStars(): this { return this.givenInvalidInput(ProgressValidationMother.negativeStars()); }
  public givenLevelZero(): this { return this.givenInvalidInput(ProgressValidationMother.zeroLevel()); }
  public whenValidating(): this {
    try {
      switch (this.example.kind) {
        case 'variant': validateVariantId(this.example.value); break;
        case 'score': validateHighScore(this.example.value); break;
        case 'stars': validateStarRating(this.example.value); break;
        case 'level': validateLevelIndex(this.example.value); break;
      }
    } catch (error) { this.error = error; }
    return this;
  }
  public thenInputIsRejected(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe(this.example.message);
    return this;
  }
}

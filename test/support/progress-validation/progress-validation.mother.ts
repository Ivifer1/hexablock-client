export class ProgressValidationMother {
  public static emptyVariant() { return { kind: 'variant' as const, value: '   ', message: 'VariantId must not be empty' }; }
  public static negativeScore() { return { kind: 'score' as const, value: -5, message: 'HighScore must be a non-negative integer (>= 0). Received: -5' }; }
  public static tooManyStars() { return { kind: 'stars' as const, value: 4, message: 'StarRating must be an integer between 0 and 3. Received: 4' }; }
  public static negativeStars() { return { kind: 'stars' as const, value: -1, message: 'StarRating must be an integer between 0 and 3. Received: -1' }; }
  public static zeroLevel() { return { kind: 'level' as const, value: 0, message: 'LevelIndex must be a positive integer (>= 1). Received: 0' }; }
}

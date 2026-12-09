import type {
  IScoringPolicy,
  ScoreResult,
  TurnScoreContext,
} from '../../rules/iscoring-policy';
import type { ICoord } from '../../topology/icoord';
import {
  FIT_EVENT_TYPES,
  type FitStarThreshold,
  type FitState,
} from './hexa-fit-types';

export interface HexaFitScoringConfig {
  readonly pointsPerPlacedCell?: number;
  readonly pointsPerAdjacentContact?: number;
  readonly removalPenalty?: number;
  readonly completionBonusPerStar?: number;
}

const DEFAULT_POINTS_PER_CELL = 25;
const DEFAULT_POINTS_PER_CONTACT = 15;
const DEFAULT_REMOVAL_PENALTY = 10;
const DEFAULT_COMPLETION_BONUS_PER_STAR = 200;

/**
 * Pure star evaluation following docs/specs/level-format.md:
 * Returns the first threshold whose maxMoves AND maxSeconds are both met,
 * guaranteeing at least 1 star upon completion.
 */
export function evaluateFitStars(
  thresholds: readonly FitStarThreshold[],
  moveCount: number,
  elapsedSeconds: number,
): 1 | 2 | 3 {
  for (const threshold of thresholds) {
    if (moveCount <= threshold.maxMoves && elapsedSeconds <= threshold.maxSeconds) {
      return threshold.stars;
    }
  }
  return 1;
}

/**
 * HexaFitScoringPolicy (GoF Strategy implementing IScoringPolicy)
 *
 * Computes turn points (placement area, seam-fit adjacency bonus, completion bonus)
 * and evaluates 1..3 stars when the closed figure is completed (FR-012).
 */
export class HexaFitScoringPolicy<TCoord extends ICoord, TDirection>
  implements IScoringPolicy<FitState<TCoord, TDirection>>
{
  private readonly pointsPerPlacedCell: number;
  private readonly pointsPerAdjacentContact: number;
  private readonly removalPenalty: number;
  private readonly completionBonusPerStar: number;

  public constructor(config: HexaFitScoringConfig = {}) {
    this.pointsPerPlacedCell = config.pointsPerPlacedCell ?? DEFAULT_POINTS_PER_CELL;
    this.pointsPerAdjacentContact =
      config.pointsPerAdjacentContact ?? DEFAULT_POINTS_PER_CONTACT;
    this.removalPenalty = config.removalPenalty ?? DEFAULT_REMOVAL_PENALTY;
    this.completionBonusPerStar =
      config.completionBonusPerStar ?? DEFAULT_COMPLETION_BONUS_PER_STAR;
  }

  public calculateTurnScore(
    context: TurnScoreContext<FitState<TCoord, TDirection>>,
  ): ScoreResult {
    const { beforeState, afterState, events, elapsedSeconds } = context;
    const { telemetry } = afterState;
    const effectiveSeconds = elapsedSeconds ?? afterState.elapsedSeconds;

    const placementPoints =
      telemetry.lastAction === 'place'
        ? telemetry.lastPieceSize * this.pointsPerPlacedCell
        : 0;
    const seamPoints =
      telemetry.lastAction === 'place'
        ? telemetry.adjacentContacts * this.pointsPerAdjacentContact
        : 0;
    const removalDelta =
      telemetry.lastAction === 'remove' ? -this.removalPenalty : 0;

    const completed = events.some((event) => event.type === FIT_EVENT_TYPES.FIGURE_COMPLETED);
    const starsEarned = completed
      ? evaluateFitStars(afterState.starThresholds, afterState.moveCount, effectiveSeconds)
      : undefined;
    const completionBonus =
      starsEarned !== undefined ? starsEarned * this.completionBonusPerStar : 0;

    const rawDelta = placementPoints + seamPoints + removalDelta + completionBonus;
    const newTotalScore = Math.max(0, beforeState.score + rawDelta);
    const pointsEarned = newTotalScore - beforeState.score;

    return Object.freeze({
      pointsEarned,
      newTotalScore,
      multiplier: starsEarned ?? 1,
      ...(starsEarned !== undefined ? { starsEarned } : {}),
      breakdown: Object.freeze({
        placement: placementPoints,
        seamFit: seamPoints,
        completion: completionBonus,
      }),
    });
  }
}

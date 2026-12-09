import type { IScoringPolicy, ScoreResult, TurnScoreContext } from '../../rules/iscoring-policy';
import type { ICoord } from '../../topology/icoord';
import { LINES_EVENT_TYPES, type LinesState } from './hexa-lines-types';

export interface LinesScoringConfig {
  readonly pointsPerPlacedCell?: number;
  readonly pointsPerClearedLine?: number;
  readonly bonusPerStreakStep?: number;
}

const DEFAULT_POINTS_PER_CELL = 10;
const DEFAULT_POINTS_PER_LINE = 100;
const DEFAULT_STREAK_STEP_BONUS = 50;

/**
 * LinesScoringPolicy<TCoord, TDirection> (GoF Strategy implementing IScoringPolicy)
 *
 * Geometry-agnostic scoring formula (FR-007):
 * - Placement: `lastPlacedCellCount * pointsPerPlacedCell`
 * - Lines + Combo: `linesCleared * pointsPerClearedLine * linesCleared`
 * - Streak: `(streak - 1) * bonusPerStreakStep` when `linesCleared > 0` and `streak > 1`
 */
export class LinesScoringPolicy<TCoord extends ICoord, TDirection>
  implements IScoringPolicy<LinesState<TCoord, TDirection>>
{
  private readonly pointsPerPlacedCell: number;
  private readonly pointsPerClearedLine: number;
  private readonly bonusPerStreakStep: number;

  public constructor(config: LinesScoringConfig = {}) {
    this.pointsPerPlacedCell = config.pointsPerPlacedCell ?? DEFAULT_POINTS_PER_CELL;
    this.pointsPerClearedLine = config.pointsPerClearedLine ?? DEFAULT_POINTS_PER_LINE;
    this.bonusPerStreakStep = config.bonusPerStreakStep ?? DEFAULT_STREAK_STEP_BONUS;
  }

  public calculateTurnScore(
    context: TurnScoreContext<LinesState<TCoord, TDirection>>,
  ): ScoreResult {
    const placementPoints = context.afterState.lastPlacedCellCount * this.pointsPerPlacedCell;
    const linesCleared = this.extractLinesCleared(context);
    const multiplier = linesCleared > 0 ? linesCleared : 1;
    const linePoints =
      linesCleared > 0 ? linesCleared * this.pointsPerClearedLine * multiplier : 0;
    const streak = context.afterState.streak;
    const streakBonus =
      linesCleared > 0 && streak > 1 ? (streak - 1) * this.bonusPerStreakStep : 0;

    const pointsEarned = placementPoints + linePoints + streakBonus;
    const newTotalScore = context.beforeState.score + pointsEarned;

    return Object.freeze({
      pointsEarned,
      newTotalScore,
      multiplier,
      breakdown: Object.freeze({
        placement: placementPoints,
        lines: linePoints,
        streak: streakBonus,
      }),
    });
  }

  private extractLinesCleared(
    context: TurnScoreContext<LinesState<TCoord, TDirection>>,
  ): number {
    const clearedEvent = context.events.find(
      (event) => event.type === LINES_EVENT_TYPES.LINES_CLEARED,
    );
    const raw = clearedEvent?.payload?.linesCleared;
    return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 ? raw : 0;
  }
}

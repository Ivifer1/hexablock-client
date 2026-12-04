import type { IScoringPolicy, ScoreResult, TurnScoreContext } from '../../rules/iscoring-policy';
import type { ICoord } from '../../topology/icoord';
import type { SortState } from './hexa-sort-types';

export interface HexaSortScoringConfig {
  readonly pointsPerTransferredTile?: number;
  readonly pointsPerClearedStack?: number;
  readonly cascadeStepBonus?: number;
}

const DEFAULT_POINTS_PER_TRANSFERRED_TILE = 5;
const DEFAULT_POINTS_PER_CLEARED_STACK = 100;
const DEFAULT_CASCADE_STEP_BONUS = 25;

/**
 * HexaSortScoringPolicy (GoF Strategy implementing IScoringPolicy)
 *
 * Awards points for transferred tiles, cleared stacks (>= 10 tiles), and
 * multi-step cascade chain reactions.
 */
export class HexaSortScoringPolicy<TCoord extends ICoord, TDirection>
  implements IScoringPolicy<SortState<TCoord, TDirection>>
{
  private readonly pointsPerTransferredTile: number;
  private readonly pointsPerClearedStack: number;
  private readonly cascadeStepBonus: number;

  public constructor(config: HexaSortScoringConfig = {}) {
    this.pointsPerTransferredTile =
      config.pointsPerTransferredTile ?? DEFAULT_POINTS_PER_TRANSFERRED_TILE;
    this.pointsPerClearedStack =
      config.pointsPerClearedStack ?? DEFAULT_POINTS_PER_CLEARED_STACK;
    this.cascadeStepBonus = config.cascadeStepBonus ?? DEFAULT_CASCADE_STEP_BONUS;
  }

  public calculateTurnScore(
    context: TurnScoreContext<SortState<TCoord, TDirection>>,
  ): ScoreResult {
    const { beforeState, afterState } = context;

    const transferPoints =
      afterState.lastTilesTransferred * this.pointsPerTransferredTile;
    const clearPoints =
      afterState.lastStacksCleared * this.pointsPerClearedStack;
    const cascadeBonus =
      afterState.lastCascadeDepth > 1
        ? (afterState.lastCascadeDepth - 1) * this.cascadeStepBonus
        : 0;

    const pointsEarned = transferPoints + clearPoints + cascadeBonus;
    const newTotalScore = beforeState.score + pointsEarned;

    return Object.freeze({
      pointsEarned,
      newTotalScore,
      multiplier: Math.max(1, afterState.lastCascadeDepth),
      breakdown: Object.freeze({
        transferPoints,
        clearPoints,
        cascadeBonus,
      }),
    });
  }
}

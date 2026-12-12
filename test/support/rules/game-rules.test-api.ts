import { expect } from '@jest/globals';
import { RulesLifecycleTestAPI as LegacyAPI } from '../../_support/rules/rules-lifecycle-test-api';

/** Testing API for generic turn and scoring contracts. */
export class GameRulesTestAPI {
  private readonly api = LegacyAPI.create();
  private scoringScenarioPrepared = false;

  private constructor() {}

  public static create(): GameRulesTestAPI {
    return new GameRulesTestAPI();
  }

  public givenAnArenaWithAnOccupiedCenterCell(): this {
    this.api.givenArenaWithCenterCellOccupied('occupied', 5);
    return this;
  }

  public givenAFreshPlayingArena(): this {
    this.api.givenFreshPlayingArena();
    return this;
  }

  public givenAnArenaReadyForACombo(): this {
    this.api.givenArenaWithThreeCellsPlacedForCombo();
    return this;
  }

  public givenATargetScoreReached(): this {
    this.api.givenTargetScoreReached(50, 50);
    return this;
  }

  public givenAnArenaWithNoValidMoves(): this {
    this.api.givenFullyBlockedArena();
    return this;
  }

  public givenATargetScoreNotYetReached(): this {
    this.api.givenTargetScoreReached(10, 100);
    return this;
  }

  public givenAWinningComboTransition(): this {
    this.scoringScenarioPrepared = true;
    return this;
  }

  public whenCheckingTheMoveAtTheCenter(): this {
    this.api.whenCheckingMoveLegalityAt(1, 0);
    return this;
  }

  public whenCheckingTheMoveAtAnOccupiedCell(): this {
    this.api.whenCheckingMoveLegalityAt(0, 0);
    return this;
  }

  public whenCheckingTheMoveOutsideTheArena(): this {
    this.api.whenCheckingMoveLegalityAt(99, 99);
    return this;
  }

  public whenApplyingALegalMove(): this {
    this.api.whenApplyingMoveAt(1, -1, 'c1', 15);
    return this;
  }

  public whenApplyingAnIllegalMove(): this {
    this.api.whenApplyingMoveAt(99, 99, 'invalid', 5);
    return this;
  }

  public whenResolvingTheTurn(): this {
    this.api.whenResolvingTurnEffects();
    return this;
  }

  public whenEvaluatingTheTurnStatus(): this {
    this.api.whenEvaluatingEndOfTurnStatus();
    return this;
  }

  public whenScoringAWinningCombo(): this {
    if (!this.scoringScenarioPrepared) {
      throw new Error('A winning combo transition must be prepared first.');
    }
    this.api.whenScoringWinningComboTransition();
    return this;
  }

  public thenTheMoveIsLegal(): this {
    expect(this.api.isMoveLegal).toBe(true);
    return this;
  }

  public thenTheMoveIsRejected(): this {
    expect(this.api.isMoveLegal).toBe(false);
    return this;
  }

  public thenThePreviousSnapshotIsUnchangedAndTheMoveCreatesANewSnapshot(): this {
    expect(this.api.isNewStateInstance).toBe(true);
    expect(this.api.initialSnapshotSummary).toEqual({
      moveCount: 0,
      score: 0,
      occupiedCount: 0,
    });
    expect(this.api.currentSnapshotSummary).toEqual({
      moveCount: 1,
      score: 15,
      occupiedCount: 1,
    });
    expect(this.api.cellValueAt(1, -1)).toBe(15);
    return this;
  }

  public thenTheIllegalMoveIsReported(): this {
    expect(this.api.errorMessage).toMatch(/illegal/i);
    return this;
  }

  public thenTheComboEventIsEmittedWithoutReplacingTheSnapshot(): this {
    expect(this.api.isResolutionNextStateSameSnapshot).toBe(true);
    expect(this.api.resolvedEvents).toHaveLength(1);
    expect(this.api.resolvedEvents[0].type).toBe('COMBO_TRIGGERED');
    expect(this.api.resolvedEvents[0].payload).toEqual({ count: 3 });
    return this;
  }

  public thenTheGameIsWon(): this {
    expect(this.api.status).toBe(LegacyAPI.statuses().WON);
    return this;
  }

  public thenTheGameIsLostBecauseNoMovesRemain(): this {
    expect(this.api.hasValidMoves).toBe(false);
    expect(this.api.status).toBe(LegacyAPI.statuses().LOST);
    return this;
  }

  public thenTheGameRemainsInProgress(): this {
    expect(this.api.hasValidMoves).toBe(true);
    expect(this.api.status).toBe(LegacyAPI.statuses().PLAYING);
    return this;
  }

  public thenTheComboScoreAndVictoryStarsAreCalculated(): this {
    expect(this.api.scoreResult?.pointsEarned).toBe(60);
    expect(this.api.scoreResult?.newTotalScore).toBe(70);
    expect(this.api.scoreResult?.multiplier).toBe(2);
    expect(this.api.scoreResult?.starsEarned).toBe(3);
    expect(this.api.scoreResult?.breakdown).toEqual({
      basePoints: 10,
      bonus: 20,
      multiplier: 2,
    });
    return this;
  }
}

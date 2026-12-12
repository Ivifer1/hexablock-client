import { expect } from '@jest/globals';
import { LevelTestAPI as LegacyLevelTestAPI } from '../../_support/level/level-test-api';
import { LevelMother } from './level.mother';

/** Business-facing facade for level construction and initialization examples. */
export class LevelTestAPI {
  private readonly api = LegacyLevelTestAPI.create();
  private operation = '';
  private readonly identifier = LevelMother.matchingIdentifier();
  private goalType = '';
  private goalTarget = 0;

  private constructor() {}

  public static create(): LevelTestAPI {
    return new LevelTestAPI();
  }

  public givenMatchingLevelIdentifiers(): this {
    this.operation = 'ids';
    return this;
  }

  public givenAValidHexLevelWithInitialTiles(): this {
    this.operation = 'hex';
    return this;
  }

  public givenATriangularLevelWithInitialTiles(): this {
    this.operation = 'triangle';
    return this;
  }

  public givenAnEmptyLevel(): this {
    this.operation = 'empty';
    return this;
  }

  public givenAnOutOfBoundsInitialTile(): this {
    this.operation = 'outside';
    return this;
  }

  public givenDuplicateInitialTiles(): this {
    this.operation = 'duplicate';
    return this;
  }

  public givenAnEmptyGoalType(): this {
    this.operation = 'empty-goal';
    const goal = LevelMother.blankGoal();
    this.goalType = goal.type;
    this.goalTarget = goal.target;
    return this;
  }

  public givenANonPositiveGoalTarget(): this {
    return this.givenGoalTarget(0);
  }

  public givenANegativeGoalTarget(): this {
    return this.givenGoalTarget(-2);
  }

  public whenComparingLevelIdentifiers(): this {
    this.api.whenComparingIdenticalLevelIds(
      this.identifier.variantId,
      this.identifier.levelNumber,
    );
    return this;
  }

  public whenBuildingAndInitializingAHexLevel(): this {
    this.api.whenBuildingHexLevelAndInitializingBoard();
    return this;
  }

  public whenBuildingAndInitializingATriangularLevel(): this {
    this.api.whenBuildingTriangleLevelAndInitializingBoard();
    return this;
  }

  public whenBuildingTheLevel(): this {
    if (this.operation === 'empty') {
      this.api.whenBuildingEmptyLevelWithoutPiecesOrGoals();
    }
    if (this.operation === 'outside') {
      this.api.whenBuildingLevelWithOutOfBoundsInitialCell();
    }
    if (this.operation === 'duplicate') {
      this.api.whenBuildingLevelWithDuplicateInitialCell();
    }
    return this;
  }

  public whenCreatingTheGoal(): this {
    if (this.operation === 'empty-goal' || this.operation === 'invalid-target') {
      this.api.whenCreatingInvalidGoal(this.goalType, this.goalTarget);
    }
    return this;
  }

  public thenTheIdentifiersAreEqual(): this {
    expect(this.api.areLevelIdsEqual).toBe(true);
    return this;
  }

  public thenTheHexLevelAndInitialBoardContainExpectedTiles(): this {
    expect(this.api.levelKey).toBe('mode-puzzle#3');
    expect(this.api.levelPieceCount).toBe(2);
    expect(this.api.levelGoalCount).toBe(1);
    expect(this.api.hexBoardCellCount).toBe(19);
    expect(this.api.hexBoardOccupiedCount).toBe(2);
    expect(this.api.hexBoardValueAt(0, 0)).toBe(10);
    expect(this.api.hexBoardValueAt(1, 0)).toBe(20);
    return this;
  }

  public thenTheTriangularBoardContainsItsInitialTile(): this {
    expect(this.api.triangleBoardCellCount).toBe(6);
    expect(this.api.triangleBoardOccupiedCount).toBe(1);
    expect(this.api.triangleBoardValueAt(0, 0)).toBe(99);
    return this;
  }

  public thenLevelConstructionIsRejectedForTheGivenReason(): this {
    const patterns: Record<string, RegExp> = {
      empty: /at least one piece or at least one goal/i,
      outside: /outside the board shape/i,
      duplicate: /duplicate initial cell/i,
    };
    expect(this.api.errorMessage).toMatch(patterns[this.operation]);
    return this;
  }

  public thenGoalCreationIsRejected(): this {
    const expectedMessage = this.operation === 'empty-goal'
      ? /must not be empty/i
      : /positive integer/i;
    expect(this.api.errorMessage).toMatch(expectedMessage);
    return this;
  }

  private givenGoalTarget(target: number): this {
    this.operation = 'invalid-target';
    const goal = LevelMother.goalWithTarget(target);
    this.goalType = goal.type;
    this.goalTarget = goal.target;
    return this;
  }
}

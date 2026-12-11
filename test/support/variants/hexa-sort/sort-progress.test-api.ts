import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import type { ScoreResult } from '../../../../src/domain/rules/iscoring-policy';
import type { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  HexaSortVariantFactory,
  type SortState,
} from '../../../../src/domain/variants/hexa-sort';
import { SortMother } from './sort.mother';

type State = SortState<HexCoord, HexDirection>;

/** Pure scoring/progress strategies exercised independently of cascade mechanics. */
export class SortProgressTestAPI {
  private factory!: HexaSortVariantFactory;
  private state!: State;
  private scoredTurn!: State;
  private scoreResult?: ScoreResult;
  private progress?: {
    score: number;
    completed: boolean;
    stars: number | undefined;
  };

  public static create(): SortProgressTestAPI {
    return new SortProgressTestAPI();
  }
  public givenFourTransfersOneClearAndThreeCascadeSteps(): this {
    this.prepare();
    this.scoredTurn = {
      ...this.state,
      lastTilesTransferred: 4,
      lastStacksCleared: 1,
      lastCascadeDepth: 3,
    };
    return this;
  }
  public givenOneOfThreeGoalsAnd120Points(): this {
    this.prepare();
    this.state = {
      ...this.state,
      goalsCompleted: 1,
      goalTarget: 3,
      score: 120,
    };
    return this;
  }
  public givenThreeOfThreeGoalsWon(): this {
    this.givenOneOfThreeGoalsAnd120Points();
    this.state = { ...this.state, goalsCompleted: 3, status: GameStatus.WON };
    return this;
  }
  public whenTurnScoreIsCalculated(): this {
    this.scoreResult = this.factory.createScoringPolicy().calculateTurnScore({
      beforeState: this.state,
      afterState: this.scoredTurn,
      events: [],
      moveNumber: 1,
    });
    return this;
  }
  public whenProgressIsRead(): this {
    const model = this.factory.createProgressModel();
    this.progress = {
      score: model.extractScore(this.state),
      completed: model.isGoalCompleted(this.state),
      stars: model.calculateStars(this.state),
    };
    return this;
  }
  public thenTurnShouldEarn170Points(): this {
    expect(this.scoreResult?.pointsEarned).toBe(170);
    expect(this.scoreResult?.newTotalScore).toBe(170);
    return this;
  }
  public thenProgressShouldRemainIncomplete(): this {
    expect(this.progress).toEqual({
      score: 120,
      completed: false,
      stars: undefined,
    });
    return this;
  }
  public thenProgressShouldBeCompleteWithoutStars(): this {
    expect(this.progress).toEqual({
      score: 120,
      completed: true,
      stars: undefined,
    });
    return this;
  }
  private prepare(): void {
    const example = SortMother.emptyCell();
    this.factory = new HexaSortVariantFactory({ level: example.level });
    this.state = this.factory.createInitialState(
      new PredefinedPieceSource([example.offered]),
    );
  }
}

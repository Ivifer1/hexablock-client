import { HexBoard } from '../../../src/domain/board/hex-board';
import { EndlessScoreProgressModel } from '../../../src/domain/rules/endless-score-progress.model';
import type { BaseGameState } from '../../../src/domain/rules/game-state';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { LevelCompletionProgressModel } from '../../../src/domain/rules/level-completion-progress.model';
import { HexGeometryFactory } from '../../../src/domain/topology/hex-geometry-factory';
import { FakeCell } from '../../_support/fake-cell';

interface FakeLevelState extends BaseGameState<FakeCell> {
  readonly goalsCompleted: number;
  readonly goalTarget: number;
}

function createFakeState(overrides: Partial<FakeLevelState> = {}): FakeLevelState {
  return Object.freeze({
    board: new HexBoard<FakeCell>(new HexGeometryFactory().createRegularShape(1)),
    score: overrides.score ?? 120,
    moveCount: overrides.moveCount ?? 3,
    status: overrides.status ?? GameStatus.PLAYING,
    goalsCompleted: overrides.goalsCompleted ?? 0,
    goalTarget: overrides.goalTarget ?? 2,
  });
}

describe('Generic IProgressModel strategies', () => {
  it('should_extract_score_without_goal_or_stars_when_using_endless_score_progress_model', () => {
    // Arrange
    const model = new EndlessScoreProgressModel<FakeLevelState>();
    const state = createFakeState({ score: 2048, status: GameStatus.WON });

    // Act
    const score = model.extractScore(state);
    const completed = model.isGoalCompleted(state);
    const stars = model.calculateStars(state);

    // Assert
    expect(score).toBe(2048);
    expect(completed).toBe(false);
    expect(stars).toBeUndefined();
  });

  it('should_report_completion_on_won_status_by_default_when_using_level_completion_progress_model', () => {
    // Arrange
    const model = new LevelCompletionProgressModel<FakeLevelState>();
    const playingState = createFakeState({ status: GameStatus.PLAYING, score: 50 });
    const wonState = createFakeState({ status: GameStatus.WON, score: 350 });

    // Act & Assert
    expect(model.extractScore(playingState)).toBe(50);
    expect(model.isGoalCompleted(playingState)).toBe(false);
    expect(model.calculateStars(playingState)).toBeUndefined();

    expect(model.extractScore(wonState)).toBe(350);
    expect(model.isGoalCompleted(wonState)).toBe(true);
    expect(model.calculateStars(wonState)).toBeUndefined();
  });

  it('should_evaluate_custom_goal_and_stars_only_after_completion_when_options_are_provided', () => {
    // Arrange
    const model = new LevelCompletionProgressModel<FakeLevelState>({
      isGoalCompleted: (s) => s.status === GameStatus.WON || s.goalsCompleted >= s.goalTarget,
      calculateStars: (s) => (s.moveCount <= 3 ? 3 : 2),
    });
    const incomplete = createFakeState({ goalsCompleted: 1, goalTarget: 2, moveCount: 2 });
    const completed = createFakeState({ goalsCompleted: 2, goalTarget: 2, moveCount: 3 });

    // Act & Assert
    expect(model.isGoalCompleted(incomplete)).toBe(false);
    expect(model.calculateStars(incomplete)).toBeUndefined();
    expect(model.isGoalCompleted(completed)).toBe(true);
    expect(model.calculateStars(completed)).toBe(3);
  });
});

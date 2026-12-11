import { GameEngine, type MoveOutcome } from '../../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  ColorStack,
  HexaSortVariantFactory,
  SORT_EVENT_TYPES,
  type SortMove,
  type SortState,
} from '../../../../src/domain/variants/hexa-sort';
import { SortMother, type SortExample } from './sort.mother';

type State = SortState<HexCoord, HexDirection>;

/** Real Sort factory, rules and engine; only the offered pieces are deterministic test data. */
export class SortTestAPI {
  private factory!: HexaSortVariantFactory;
  private engine!: GameEngine<ColorStack, SortMove<HexCoord>, State>;
  private random!: SeededRandom;
  private target!: HexCoord;
  private outcome?: MoveOutcome<State>;
  private before?: ReturnType<SortTestAPI['observe']>;
  private beforeLatestMove?: ReturnType<SortTestAPI['observe']>;

  public static create(): SortTestAPI {
    return new SortTestAPI();
  }
  public givenEmptyCell(): this {
    return this.prepare(SortMother.emptyCell());
  }
  public givenOccupiedCell(): this {
    return this.prepare(SortMother.occupiedCell());
  }
  public givenOutsideCell(): this {
    return this.prepare(SortMother.outsideCell());
  }
  public givenLargerMatchingNeighbor(): this {
    return this.prepare(SortMother.largerNeighbor());
  }
  public givenEqualMatchingNeighbor(): this {
    return this.prepare(SortMother.equalNeighbor());
  }
  public givenTwoExposedColors(): this {
    return this.prepare(SortMother.exposedColors());
  }
  public givenMixedPileReachingTen(): this {
    return this.prepare(SortMother.mixedPileAtTen());
  }
  public givenFinalGoalWithinReach(): this {
    return this.prepare(SortMother.lastGoal());
  }
  public givenLastFreeCell(): this {
    return this.prepare(SortMother.lastFreeCell());
  }
  public givenCenterHole(): this {
    return this.prepare(SortMother.centerHole());
  }
  public givenLaterLevelReachingTen(): this {
    return this.prepare(SortMother.laterLevelAtTen());
  }
  public givenLaterLevelReachingTwelve(): this {
    return this.prepare(SortMother.laterLevelAtTwelve());
  }
  public givenOfficialSessionAfterTwoMoves(): this {
    this.givenOfficialSessionAfterOneMove();
    this.beforeLatestMove = this.observe();
    const second = this.engine.applyMove({ target: this.target });
    expect(second.success).toBe(true);
    expect(this.engine.getState().moveCount).toBe(2);
    expect(this.engine.canUndo()).toBe(true);
    return this;
  }
  public givenOfficialSessionAfterLatestUndo(): this {
    this.givenOfficialSessionAfterTwoMoves();
    expect(this.engine.undo().success).toBe(true);
    expect(this.engine.getState().moveCount).toBe(1);
    expect(this.engine.canUndo()).toBe(false);
    return this;
  }
  public givenOfficialSessionAfterOneMove(): this {
    this.prepare(SortMother.officialSession(), true);
    expect(this.engine.getState().moveCount).toBe(0);
    expect(this.engine.canUndo()).toBe(false);
    const first = this.engine.applyMove({ target: new HexCoord(0, 0) });
    expect(first.success).toBe(true);
    expect(this.engine.getState().moveCount).toBe(1);
    this.target = new HexCoord(2, 0);
    this.before = this.observe();
    return this;
  }
  public whenStackIsPlaced(): this {
    this.before = this.observe();
    this.outcome = this.engine.applyMove({ target: this.target });
    return this;
  }
  public whenUndoIsRequested(): this {
    this.before = this.observe();
    this.outcome = this.engine.undo();
    return this;
  }
  public thenMoveShouldBeRejectedWithoutEffects(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.outcome?.failureReason).toBeDefined();
    expect(this.outcome?.events).toEqual([]);
    expect(this.outcome?.scoreResult).toBeUndefined();
    expect(this.observe()).toEqual(this.before);
    return this;
  }
  public thenOfferedStackShouldBePlacedAndReplaced(): this {
    this.thenMoveShouldSucceed();
    expect(this.tiles(0, 0)).toEqual(['cyan', 'cyan']);
    expect(this.engine.getState().currentStack.tiles).toEqual([
      'violet',
      'violet',
    ]);
    expect(this.engine.getState().lastPlacedCoord?.key).toBe(
      new HexCoord(0, 0).key,
    );
    expect(this.engine.getState().moveCount).toBe(1);
    expect(this.engine.getState().status).toBe(GameStatus.PLAYING);
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.STACK_PLACED,
      ),
    ).toBe(true);
    return this;
  }
  public thenLargerNeighborShouldReceiveTwoTiles(): this {
    this.thenMoveShouldSucceed();
    expect(this.tiles(0, 0)).toEqual([
      'cyan',
      'cyan',
      'cyan',
      'cyan',
      'cyan',
      'cyan',
    ]);
    expect(this.tiles(1, 0)).toBeUndefined();
    expect(this.engine.getState().lastTilesTransferred).toBe(2);
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.CASCADE_TRANSFER,
      ),
    ).toBe(true);
    return this;
  }
  public thenNewPileShouldWinTheTie(): this {
    this.thenMoveShouldSucceed();
    expect(this.tiles(1, 0)).toEqual([
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
    ]);
    expect(this.tiles(0, 0)).toBeUndefined();
    return this;
  }
  public thenBothExposedColorsShouldCascade(): this {
    this.thenMoveShouldSucceed();
    expect(this.tiles(1, 0)).toEqual(['rose', 'rose', 'rose', 'rose', 'rose']);
    expect(this.tiles(-1, 0)).toEqual([
      'emerald',
      'emerald',
      'emerald',
      'emerald',
      'emerald',
    ]);
    expect(this.tiles(0, 0)).toBeUndefined();
    expect(this.engine.getState().lastCascadeDepth).toBeGreaterThanOrEqual(2);
    return this;
  }
  public thenTopGroupShouldClearAndPreserveLowerColors(): this {
    this.thenOnePileShouldClearAt(0, 0, ['amber', 'amber']);
    expect(this.tiles(1, 0)).toBeUndefined();
    return this;
  }
  public thenTenShouldRemainBelowTheLaterLevelThreshold(): this {
    this.thenMoveShouldSucceed();
    const state = this.engine.getState();
    expect(state.levelNumber).toBe(5);
    expect(state.clearThreshold).toBe(12);
    expect(this.tiles(1, 0)).toEqual([
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
      'rose',
    ]);
    expect(this.tiles(0, 0)).toBeUndefined();
    expect(state.goalsCompleted).toBe(0);
    expect(state.lastStacksCleared).toBe(0);
    expect(state.totalStacksCleared).toBe(0);
    expect(state.clearedStackCoords).toEqual([]);
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.STACK_CLEARED,
      ),
    ).toBe(false);
    return this;
  }
  public thenTwelveShouldClearInTheLaterLevel(): this {
    expect(this.engine.getState().levelNumber).toBe(5);
    this.thenOnePileShouldClearAt(1, 0);
    expect(this.tiles(0, 0)).toBeUndefined();
    return this;
  }
  public thenLevelShouldBeWon(): this {
    this.thenMoveShouldSucceed();
    expect(this.engine.getState().goalsCompleted).toBe(3);
    expect(this.engine.getState().status).toBe(GameStatus.WON);
    expect(
      this.factory
        .createProgressModel()
        .isGoalCompleted(this.engine.getState()),
    ).toBe(true);
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.GOAL_REACHED,
      ),
    ).toBe(true);
    return this;
  }
  public thenFullBoardShouldLoseBeforeItsGoal(): this {
    this.thenMoveShouldSucceed();
    const state = this.engine.getState();
    expect(state.board.isFull()).toBe(true);
    expect(this.factory.createRules().hasValidMoves(state)).toBe(false);
    expect(state.goalsCompleted).toBe(0);
    expect(state.status).toBe(GameStatus.LOST);
    return this;
  }
  public thenSecondMoveShouldBeCounted(): this {
    this.thenMoveShouldSucceed();
    expect(this.engine.getState().moveCount).toBe(2);
    return this;
  }
  public thenLatestMoveShouldBeRestoredWithNoFurtherUndo(): this {
    this.thenMoveShouldSucceed();
    expect(this.outcome?.events).toEqual([]);
    expect(this.outcome?.scoreResult).toBeUndefined();
    expect(this.observe()).toEqual({
      ...this.beforeLatestMove,
      undoCount: 0,
      redoCount: 1,
    });
    expect(this.engine.getState().moveCount).toBe(1);
    expect(this.engine.canUndo()).toBe(false);
    expect(this.engine.canRedo()).toBe(true);
    return this;
  }
  private thenOnePileShouldClearAt(
    q: number,
    r: number,
    remainingTiles?: readonly string[],
  ): void {
    this.thenMoveShouldSucceed();
    const state = this.engine.getState();
    expect(state.goalsCompleted).toBe(1);
    expect(state.lastStacksCleared).toBe(1);
    expect(state.totalStacksCleared).toBe(1);
    expect(this.tiles(q, r)).toEqual(remainingTiles);
    expect(state.clearedStackCoords.map((coord) => coord.key)).toContain(
      new HexCoord(q, r).key,
    );
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.STACK_CLEARED,
      ),
    ).toBe(true);
  }
  private thenMoveShouldSucceed(): void {
    expect(this.outcome?.success).toBe(true);
    expect(this.outcome?.failureReason).toBeUndefined();
  }
  private prepare(example: SortExample, generated = false): this {
    this.factory = new HexaSortVariantFactory({ level: example.level });
    this.random = new SeededRandom(example.level.seed);
    const pieces = generated
      ? this.factory.createPieceSource(this.random)
      : new PredefinedPieceSource([example.offered, example.next]);
    this.engine = new GameEngine({
      rules: this.factory.createRules(this.random, pieces),
      scoring: this.factory.createScoringPolicy(),
      random: this.random,
      undoLimit: this.factory.createUndoLimit(),
    });
    const state = this.factory.createInitialState(pieces);
    this.engine.start({
      ...state,
      goalsCompleted: example.goals ?? 0,
      totalStacksCleared: example.goals ?? 0,
    });
    this.target = example.target;
    return this;
  }
  private tiles(q: number, r: number): readonly string[] | undefined {
    return this.engine.getState().board.getCell(new HexCoord(q, r))?.tiles;
  }
  private observe() {
    const state = this.engine.getState();
    return {
      ...state,
      board: [...state.board.shape.allCoords()].map((coord) => ({
        coord: coord.key,
        tiles: state.board.getCell(coord)?.tiles,
      })),
      random: this.random.snapshot(),
      undoCount: this.engine.undoCount,
      redoCount: this.engine.redoCount,
    };
  }
}

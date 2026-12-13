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
  type HexaSortColor,
  type HexaSortLevelConfig,
  type SortMove,
  type SortState,
} from '../../../../src/domain/variants/hexa-sort';
import { SortMother } from './sort.mother';

type State = SortState<HexCoord, HexDirection>;

interface StackDraft {
  readonly q: number;
  readonly r: number;
  readonly tiles: readonly HexaSortColor[];
}

/** Real Sort factory, rules and engine; test scenarios configure visible data via fluent builders. */
export class SortTestAPI {
  private level: HexaSortLevelConfig = SortMother.emptyCell().level;
  private initialStacks: StackDraft[] = [];
  private offered: ColorStack = SortMother.stack('cyan', 2);
  private next: ColorStack = SortMother.stack('violet', 2);
  private target: HexCoord = new HexCoord(0, 0);
  private startingGoals = 0;
  private useGeneratedPieces = false;
  private started = false;

  private factory!: HexaSortVariantFactory;
  private engine!: GameEngine<ColorStack, SortMove<HexCoord>, State>;
  private random!: SeededRandom;
  private outcome?: MoveOutcome<State>;
  private before?: ReturnType<SortTestAPI['observe']>;
  private beforeLatestMove?: ReturnType<SortTestAPI['observe']>;

  public static create(): SortTestAPI {
    return new SortTestAPI();
  }

  public givenEmptyBoard(): this {
    this.level = SortMother.emptyCell().level;
    this.initialStacks = [];
    this.useGeneratedPieces = false;
    this.started = false;
    return this;
  }

  public givenOfficialLevel(levelNumber: number): this {
    const level = SortMother.officialLevels().find(
      (entry) => entry.levelNumber === levelNumber,
    );
    if (!level) {
      throw new Error(`Official Hexa Sort level ${levelNumber} not found`);
    }
    this.level = { ...level, initialStacks: [] };
    this.initialStacks = [];
    this.useGeneratedPieces = false;
    this.started = false;
    return this;
  }

  public givenNeighborStack(
    q: number,
    r: number,
    color: HexaSortColor,
    count: number,
  ): this {
    this.initialStacks.push({
      q,
      r,
      tiles: SortMother.stack(color, count).tiles,
    });
    return this;
  }

  public givenMixedStack(
    q: number,
    r: number,
    tiles: readonly HexaSortColor[],
  ): this {
    this.initialStacks.push({ q, r, tiles: [...tiles] });
    return this;
  }

  public givenOfferedStack(color: HexaSortColor, count: number): this {
    this.offered = SortMother.stack(color, count);
    return this;
  }

  public givenNextStack(color: HexaSortColor, count: number): this {
    this.next = SortMother.stack(color, count);
    return this;
  }

  public givenTargetCell(q: number, r: number): this {
    this.target = new HexCoord(q, r);
    return this;
  }

  public givenGoalProgress(completed: number, target: number): this {
    this.startingGoals = completed;
    this.level = { ...this.level, clearedStacks: target };
    return this;
  }

  public givenBoardFullExceptLastCell(goalTarget: number): this {
    const example = SortMother.lastFreeCell();
    this.level = {
      ...example.level,
      clearedStacks: goalTarget,
      initialStacks: example.level.initialStacks,
    };
    this.initialStacks = (example.level.initialStacks ?? []).map((entry) => ({
      q: entry.q,
      r: entry.r,
      tiles: [...entry.tiles],
    }));
    this.offered = example.offered;
    this.next = example.next;
    this.target = example.target;
    this.useGeneratedPieces = false;
    this.started = false;
    return this;
  }

  public givenOfficialSessionAfterOneMove(): this {
    this.level = SortMother.firstLevel();
    this.initialStacks = (this.level.initialStacks ?? []).map((entry) => ({
      q: entry.q,
      r: entry.r,
      tiles: [...entry.tiles],
    }));
    this.useGeneratedPieces = true;
    this.bootEngine();
    if (this.engine.getState().moveCount !== 0 || this.engine.canUndo()) {
      throw new Error('Expected fresh official Sort session before first move');
    }
    const first = this.engine.applyMove({ target: new HexCoord(0, 0) });
    if (!first.success || this.engine.getState().moveCount !== 1) {
      throw new Error('Failed to arrange first official Sort move at (0, 0)');
    }
    this.target = new HexCoord(2, 0);
    this.before = this.observe();
    return this;
  }

  public givenOfficialSessionAfterTwoMoves(): this {
    this.givenOfficialSessionAfterOneMove();
    this.beforeLatestMove = this.observe();
    const second = this.engine.applyMove({ target: this.target });
    if (
      !second.success ||
      this.engine.getState().moveCount !== 2 ||
      !this.engine.canUndo()
    ) {
      throw new Error('Failed to arrange second official Sort move');
    }
    return this;
  }

  public givenOfficialSessionAfterLatestUndo(): this {
    this.givenOfficialSessionAfterTwoMoves();
    const undone = this.engine.undo();
    if (
      !undone.success ||
      this.engine.getState().moveCount !== 1 ||
      this.engine.canUndo()
    ) {
      throw new Error('Failed to arrange latest Sort undo');
    }
    return this;
  }

  public whenStackIsPlaced(): this {
    if (!this.started) {
      this.bootEngine();
    }
    this.before = this.observe();
    this.outcome = this.engine.applyMove({ target: this.target });
    return this;
  }

  public whenUndoIsRequested(): this {
    if (!this.started) {
      this.bootEngine();
    }
    this.before = this.observe();
    this.outcome = this.engine.undo();
    return this;
  }

  public thenMoveShouldSucceed(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.outcome?.failureReason).toBeUndefined();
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

  public thenCellShouldHaveTiles(
    q: number,
    r: number,
    color: HexaSortColor,
    count: number,
  ): this {
    expect(this.tiles(q, r)).toEqual(SortMother.stack(color, count).tiles);
    return this;
  }

  public thenCellShouldHaveExactTiles(
    q: number,
    r: number,
    expected: readonly HexaSortColor[],
  ): this {
    expect(this.tiles(q, r)).toEqual(expected);
    return this;
  }

  public thenCellShouldBeEmpty(q: number, r: number): this {
    expect(this.tiles(q, r)).toBeUndefined();
    return this;
  }

  public thenOfferedStackShouldBe(color: HexaSortColor, count: number): this {
    expect(this.engine.getState().currentStack.tiles).toEqual(
      SortMother.stack(color, count).tiles,
    );
    return this;
  }

  public thenLastPlacedCoordShouldBe(q: number, r: number): this {
    expect(this.engine.getState().lastPlacedCoord?.key).toBe(
      new HexCoord(q, r).key,
    );
    return this;
  }

  public thenMoveCountShouldBe(expected: number): this {
    expect(this.engine.getState().moveCount).toBe(expected);
    return this;
  }

  public thenStatusShouldBe(expected: GameStatus): this {
    expect(this.engine.getState().status).toBe(expected);
    return this;
  }

  public thenTilesTransferredShouldBe(expected: number): this {
    expect(this.engine.getState().lastTilesTransferred).toBe(expected);
    return this;
  }

  public thenCascadeDepthShouldBeAtLeast(minimum: number): this {
    expect(this.engine.getState().lastCascadeDepth).toBeGreaterThanOrEqual(
      minimum,
    );
    return this;
  }

  public thenEventShouldBeEmitted(eventType: string): this {
    expect(
      this.outcome?.events.some((event) => event.type === eventType),
    ).toBe(true);
    return this;
  }

  public thenClearThresholdShouldBe(threshold: number): this {
    expect(this.engine.getState().clearThreshold).toBe(threshold);
    return this;
  }

  public thenNoStackShouldClear(): this {
    const state = this.engine.getState();
    expect(state.goalsCompleted).toBe(0);
    expect(state.lastStacksCleared).toBe(0);
    expect(state.totalStacksCleared).toBe(0);
    expect(state.clearedStackCoords).toEqual([]);
    expect(
      this.outcome?.events.some(
        (event) => event.type === SORT_EVENT_TYPES.STACK_CLEARED,
      ),
    ).toBe(false);
    return this;
  }

  public thenOneStackShouldClearAt(
    q: number,
    r: number,
    remainingTiles?: readonly HexaSortColor[],
  ): this {
    this.thenMoveShouldSucceed();
    const state = this.engine.getState();
    expect(state.goalsCompleted).toBe(this.startingGoals + 1);
    expect(state.lastStacksCleared).toBe(1);
    expect(state.totalStacksCleared).toBe(this.startingGoals + 1);
    expect(this.tiles(q, r)).toEqual(remainingTiles);
    expect(state.clearedStackCoords.map((coord) => coord.key)).toContain(
      new HexCoord(q, r).key,
    );
    return this.thenEventShouldBeEmitted(SORT_EVENT_TYPES.STACK_CLEARED);
  }

  public thenLevelShouldBeWon(expectedGoals: number): this {
    this.thenMoveShouldSucceed();
    const state = this.engine.getState();
    expect(state.goalsCompleted).toBe(expectedGoals);
    expect(state.status).toBe(GameStatus.WON);
    expect(this.factory.createProgressModel().isGoalCompleted(state)).toBe(
      true,
    );
    return this.thenEventShouldBeEmitted(SORT_EVENT_TYPES.GOAL_REACHED);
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

  private bootEngine(): void {
    const levelConfig: HexaSortLevelConfig = {
      ...this.level,
      initialStacks: this.initialStacks.map((entry) => ({
        q: entry.q,
        r: entry.r,
        tiles: [...entry.tiles],
      })),
    };
    this.factory = new HexaSortVariantFactory({ level: levelConfig });
    this.random = new SeededRandom(levelConfig.seed);
    const pieces = this.useGeneratedPieces
      ? this.factory.createPieceSource(this.random)
      : new PredefinedPieceSource([this.offered, this.next]);
    this.engine = new GameEngine({
      rules: this.factory.createRules(this.random, pieces),
      scoring: this.factory.createScoringPolicy(),
      random: this.random,
      undoLimit: this.factory.createUndoLimit(),
    });
    const state = this.factory.createInitialState(pieces);
    this.engine.start({
      ...state,
      goalsCompleted: this.startingGoals,
      totalStacksCleared: this.startingGoals,
    });
    this.started = true;
  }

  private tiles(q: number, r: number): readonly string[] | undefined {
    return this.engine.getState().board.getCell(new HexCoord(q, r))?.tiles;
  }

  private observe() {
    const state = this.engine.getState();
    return {
      score: state.score,
      moveCount: state.moveCount,
      status: state.status,
      levelNumber: state.levelNumber,
      goalsCompleted: state.goalsCompleted,
      goalTarget: state.goalTarget,
      clearThreshold: state.clearThreshold,
      totalStacksCleared: state.totalStacksCleared,
      lastPlacedCoord: state.lastPlacedCoord?.key ?? null,
      lastCascadeDepth: state.lastCascadeDepth,
      lastTilesTransferred: state.lastTilesTransferred,
      lastStacksCleared: state.lastStacksCleared,
      clearedStackCoords: state.clearedStackCoords.map((coord) => coord.key),
      currentStack: [...state.currentStack.tiles],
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

import { GameEngine, type MoveOutcome } from '../../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { EndlessScoreProgressModel } from '../../../../src/domain/rules/endless-score-progress.model';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  HexaMergeRules, HexaMergeScoringPolicy,
  HexaMergeTileSource, HexaMergeVariantFactory, HexMergeSlideGeometryStrategy,
  MERGE_EVENT_TYPES, MergeTile, type MergeMove, type MergeState,
} from '../../../../src/domain/variants/hexa-merge';
import { MergeMother, type MergeExample } from './merge.mother';

type State = MergeState<HexCoord, HexDirection>;
type Engine = GameEngine<MergeTile, MergeMove<HexDirection>, State>;

export class MergeTestAPI {
  private engine!: Engine;
  private random!: SeededRandom;
  private example!: MergeExample;
  private outcome?: MoveOutcome<State>;
  private initial!: ReturnType<MergeTestAPI['observe']>;
  private before!: ReturnType<MergeTestAPI['observe']>;
  private undoTarget!: ReturnType<MergeTestAPI['observe']>;
  private replayTarget!: ReturnType<MergeTestAPI['observe']>;
  private seed = 99;
  private twin?: Engine;

  public static create(): MergeTestAPI { return new MergeTestAPI(); }

  public givenGame(example: MergeExample): this {
    this.example = example;
    this.random = new SeededRandom(example.seed);
    const source = example.spawn
      ? new PredefinedPieceSource(example.spawn.map((value) => new MergeTile(value)))
      : new HexaMergeTileSource(this.random);
    const factory = new HexaMergeVariantFactory({ rulesConfig: example.config });
    this.engine = new GameEngine({
      rules: new HexaMergeRules({
        geometry: new HexMergeSlideGeometryStrategy(), pieceSource: source,
        random: this.random, config: example.config,
      }),
      scoring: new HexaMergeScoringPolicy(), random: this.random,
      undoLimit: factory.createUndoLimit(),
    });
    this.engine.start(MergeMother.state(example.tiles));
    this.initial = this.observe();
    for (const direction of example.previousMoves) {
      this.undoTarget = this.observe();
      const result = this.engine.applyMove({ direction });
      expect(result.success).toBe(true);
    }
    this.before = this.observe();
    return this;
  }
  public givenLatestMoveAlreadyUndone(example: MergeExample): this {
    this.givenGame(example);
    this.replayTarget = this.observe();
    expect(this.engine.undo().success).toBe(true);
    expect(this.observe()).toEqual(this.undoTarget);
    this.before = this.observe();
    return this;
  }
  public givenStandardSeed(seed: number): this { this.seed = seed; return this; }
  public whenStarting(): this {
    const first = this.standardSession(this.seed);
    this.engine = first.engine;
    this.random = first.random;
    this.twin = this.standardSession(this.seed).engine;
    return this;
  }
  public whenSliding(): this {
    this.outcome = this.engine.applyMove({ direction: this.example.direction });
    return this;
  }
  public whenUndoing(): this { this.outcome = this.engine.undo(); return this; }
  public thenTileReachesEdge(q: number, r: number): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().board.getCell(new HexCoord(q, r))?.value).toBe(2);
    expect(this.engine.getState().board.occupiedCount).toBe(2);
    return this;
  }
  public thenSlideIsRejectedWithoutEffects(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.observe()).toEqual(this.before);
    expect(this.engine.getState().moveCount).toBe(0);
    expect(this.outcome?.events).toEqual([]);
    return this;
  }
  public thenBothPairsEarnTwelvePoints(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.board.getCell(new HexCoord(2, 0))?.value).toBe(4);
    expect(state.board.getCell(new HexCoord(1, 1))?.value).toBe(8);
    expect(this.outcome?.scoreResult?.pointsEarned).toBe(12);
    expect(state.score).toBe(12);
    expect(this.events()).toContain(MERGE_EVENT_TYPES.TILES_MERGED);
    return this;
  }
  public thenMilestoneDoesNotEndTheGame(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.highestTile).toBe(2048);
    expect(state.lastMilestoneReached).toBe(2048);
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(this.events()).toContain(MERGE_EVENT_TYPES.MILESTONE_REACHED);
    const model = new EndlessScoreProgressModel<State>();
    expect({ score: model.extractScore(state), goal: model.isGoalCompleted(state), stars: model.calculateStars(state) })
      .toEqual({ score: 2048, goal: false, stars: undefined });
    return this;
  }
  public thenTargetWinsTheGame(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().status).toBe(GameStatus.WON);
    return this;
  }
  public thenFullBoardLosesTheGame(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().board.occupiedCount).toBe(19);
    expect(this.engine.getState().status).toBe(GameStatus.LOST);
    return this;
  }
  public thenChainIs(expected: number): this {
    expect(this.outcome?.success).toBe(true);
    const payload = this.outcome?.events.find((event) => event.type === MERGE_EVENT_TYPES.TILES_MERGED)?.payload;
    expect(payload?.mergeChain).toBe(expected);
    return this;
  }
  public thenStandardSessionIsReproducible(): this {
    const state = this.engine.getState();
    expect(state.board.cellCount).toBe(19);
    expect(state.board.occupiedCount).toBe(2);
    expect(state.score).toBe(0);
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(this.engine.canUndo()).toBe(false);
    expect(this.boardValues(this.engine)).toEqual(this.boardValues(this.twin!));
    return this;
  }
  public thenOnlyLatestMoveIsRestored(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.observe()).toEqual(this.undoTarget);
    expect(this.engine.canUndo()).toBe(false);
    expect(this.engine.getState().board.occupiedCount).toBeGreaterThan(0);
    expect(this.engine.canRedo()).toBe(true);
    return this;
  }
  public thenSecondUndoIsRejected(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.observe()).toEqual(this.before);
    expect(this.before.board).not.toEqual(this.initial.board);
    expect(this.before.random).not.toBe(this.initial.random);
    expect(this.engine.canUndo()).toBe(false);
    return this;
  }
  public thenReplayRestoresTheSameSpawn(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.observe()).toEqual(this.replayTarget);
    expect(this.engine.getState().lastSpawnedKey).not.toBeNull();
    return this;
  }
  public thenOnlyOneUndoIsStored(): this {
    expect(this.outcome?.success).toBe(true);
    expect(this.engine.getState().moveCount).toBe(2);
    expect(this.engine.undoCount).toBe(1);
    return this;
  }
  private standardSession(seed: number) {
    const factory = new HexaMergeVariantFactory();
    const random = new SeededRandom(seed);
    const source = factory.createPieceSource(random);
    const engine = new GameEngine({
      rules: factory.createRules(random, source), scoring: factory.createScoringPolicy(),
      random, undoLimit: factory.createUndoLimit(),
    });
    engine.start(factory.createInitialState(random, source));
    return { engine, random };
  }
  private events() { return this.outcome?.events.map((event) => event.type) ?? []; }
  private boardValues(engine: Engine) {
    return Object.fromEntries(engine.getState().board.getOccupiedCells()
      .map((cell) => [cell.coord.key, cell.content.value]));
  }
  private observe() {
    return { ...this.engine.getState(), board: this.boardValues(this.engine), random: this.random.snapshot() };
  }
}

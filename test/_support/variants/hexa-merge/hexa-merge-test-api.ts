import { BoardBuilder } from '../../../../src/domain/board/board-builder';
import { GameEngine, type MoveOutcome } from '../../../../src/domain/engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { tryMerge, type IMergeable } from '../../../../src/domain/rules/imergeable';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import { HexDirection, HexDirections } from '../../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../../src/domain/topology/hex-geometry-factory';
import {
  HexaMergeProgressModel,
  HexaMergeRules,
  HexaMergeScoringPolicy,
  HexaMergeTileSource,
  HexaMergeVariantFactory,
  HexMergeSlideGeometryStrategy,
  LineSlideResolverService,
  MERGE_EVENT_TYPES,
  MergeTile,
  type HexaMergeRulesConfig,
  type MergeMove,
  type MergeState,
} from '../../../../src/domain/variants/hexa-merge';

export interface TilePlacement {
  readonly q: number;
  readonly r: number;
  readonly value: number;
}

class FakeMergeableToken implements IMergeable<FakeMergeableToken> {
  public readonly label: string;

  public constructor(label: string) {
    this.label = label;
  }

  public canMergeWith(other: FakeMergeableToken): boolean {
    return this.label === other.label;
  }

  public mergeWith(other: FakeMergeableToken): FakeMergeableToken {
    return new FakeMergeableToken(`${this.label}+${other.label}`);
  }
}

/**
 * HexaMergeTestAPI (Layer 2 Testing API / Fluent Facade)
 *
 * Encapsulates construction and wiring of Hexa Merge domain objects and GameEngine
 * so Layer 1 tests stay decoupled from production imports and constructors.
 */
export class HexaMergeTestAPI {
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly slideGeometry = new HexMergeSlideGeometryStrategy();
  private readonly lineResolver = new LineSlideResolverService();

  private engine?: GameEngine<
    MergeTile,
    MergeMove<HexDirection>,
    MergeState<HexCoord, HexDirection>
  >;
  private random?: SeededRandom;
  private lastOutcome?: MoveOutcome<MergeState<HexCoord, HexDirection>>;

  private constructor() {}

  public static create(): HexaMergeTestAPI {
    return new HexaMergeTestAPI();
  }

  public static statuses() {
    return GameStatus;
  }

  public static directions() {
    return HexDirection;
  }

  public static allDirections(): readonly HexDirection[] {
    return HexDirections.ALL;
  }

  public static eventTypes() {
    return MERGE_EVENT_TYPES;
  }

  // --- MergeTile helpers ---

  public createTile(value: number): MergeTile {
    return new MergeTile(value);
  }

  public tryMergeTiles(firstValue: number, secondValue: number): number | undefined {
    const merged = tryMerge(new MergeTile(firstValue), new MergeTile(secondValue));
    return merged?.value;
  }

  // --- LineSlideResolverService helpers ---

  public slideNumericLine(values: readonly (number | undefined)[]): {
    readonly cells: readonly (number | undefined)[];
    readonly mergedValues: readonly number[];
    readonly moved: boolean;
  } {
    const input = values.map((v) => (v === undefined ? undefined : new MergeTile(v)));
    const result = this.lineResolver.resolveLine(input);
    return {
      cells: result.cells.map((cell) => cell?.value),
      mergedValues: result.mergedItems.map((item) => item.value),
      moved: result.moved,
    };
  }

  public slideFakeMergeableLine(labels: readonly (string | undefined)[]): {
    readonly cells: readonly (string | undefined)[];
    readonly mergedLabels: readonly string[];
    readonly moved: boolean;
  } {
    const input = labels.map((l) => (l === undefined ? undefined : new FakeMergeableToken(l)));
    const result = this.lineResolver.resolveLine(input);
    return {
      cells: result.cells.map((cell) => cell?.label),
      mergedLabels: result.mergedItems.map((item) => item.label),
      moved: result.moved,
    };
  }

  // --- Geometry helpers ---

  public getRadius2SlideLines(direction: HexDirection): readonly (readonly string[])[] {
    const board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(this.geometryFactory)
      .withRegularShape(2)
      .build();
    return this.slideGeometry
      .getSlideLines(board, direction)
      .map((line) => line.map((cell) => cell.coord.key));
  }

  // --- TileSource helpers ---

  public sampleTileSourceValues(seed: number, count: number, fourProbability?: number): readonly number[] {
    const source = new HexaMergeTileSource(new SeededRandom(seed), fourProbability);
    const values: number[] = [];
    for (let i = 0; i < count; i += 1) {
      values.push(source.next().value);
    }
    return values;
  }

  // --- Session & Rules helpers ---

  public givenStandardSession(seed = 42, config?: HexaMergeRulesConfig): this {
    const factory = new HexaMergeVariantFactory({ rulesConfig: config });
    const random = new SeededRandom(seed);
    const tileSource = factory.createPieceSource(random);
    const rules = factory.createRules(random, tileSource);
    const scoring = factory.createScoringPolicy();

    this.random = random;
    this.engine = new GameEngine({
      rules,
      scoring,
      random,
      undoLimit: factory.createUndoLimit(),
    });
    this.engine.start(factory.createInitialState(random, tileSource));
    return this;
  }

  public givenBoardWithTiles(
    placements: readonly TilePlacement[],
    options: {
      readonly seed?: number;
      readonly nextSpawnValues?: readonly number[];
      readonly rulesConfig?: HexaMergeRulesConfig;
      readonly initialScore?: number;
      readonly unlockedMilestones?: readonly number[];
    } = {},
  ): this {
    const random = new SeededRandom(options.seed ?? 7);
    const tileSource = options.nextSpawnValues
      ? new PredefinedPieceSource(options.nextSpawnValues.map((v) => new MergeTile(v)))
      : new HexaMergeTileSource(random);

    let board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(this.geometryFactory)
      .withRegularShape(2)
      .build();

    let highestTile = 0;
    for (const p of placements) {
      board = board.setCell(new HexCoord(p.q, p.r), new MergeTile(p.value));
      if (p.value > highestTile) {
        highestTile = p.value;
      }
    }

    const factory = new HexaMergeVariantFactory({ rulesConfig: options.rulesConfig });
    const rules = new HexaMergeRules<HexCoord, HexDirection>({
      geometry: this.slideGeometry,
      pieceSource: tileSource,
      random,
      config: options.rulesConfig,
    });

    this.random = random;
    this.engine = new GameEngine({
      rules,
      scoring: new HexaMergeScoringPolicy<HexCoord, HexDirection>(),
      random,
      undoLimit: factory.createUndoLimit(),
    });

    const initialState: MergeState<HexCoord, HexDirection> = Object.freeze({
      board,
      score: options.initialScore ?? 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      highestTile,
      unlockedMilestones: Object.freeze([...(options.unlockedMilestones ?? [])]),
      lastTurnMergeScore: 0,
      mergeChainCount: 0,
      lastMovements: Object.freeze([]),
      lastMergedKeys: Object.freeze([]),
      lastSpawnedKey: null,
      lastMilestoneReached: null,
    });

    this.engine.start(initialState);
    return this;
  }

  public givenFullBoardWithNoValidMoves(): this {
    // 3-color-like alternating powers of 2 so no two adjacent hexes share a value.
    // On a hex grid, (q - r) mod 3 is a proper 3-coloring: neighbors never share the same residue!
    const palette = [2, 4, 8];
    const board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(this.geometryFactory)
      .withRegularShape(2)
      .build();
    const placements: TilePlacement[] = board.shape.allCoords().map((coord) => {
      const residue = (((coord.q - coord.r) % 3) + 3) % 3;
      return { q: coord.q, r: coord.r, value: palette[residue] };
    });

    // Make the last two cells along EAST on r=0 mergeable, or fill all 19 directly:
    return this.givenBoardWithTiles(placements, { nextSpawnValues: [16] });
  }

  public givenBoardOneMoveAwayFromDefeat(): this {
    // Proper 3-coloring [2, 4, 8] for r !== 0, and distinct powers [16, 32, 64, 128]
    // on r === 0 leaving (2, 0) empty. Sliding EAST shifts r === 0 right by 1 and spawns
    // 256 at (-2, 0), leaving a full 19-cell board with zero adjacent equal tiles.
    const palette = [2, 4, 8];
    const centerRowValues: Readonly<Record<number, number>> = {
      [-2]: 16,
      [-1]: 32,
      [0]: 64,
      [1]: 128,
    };
    const board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(this.geometryFactory)
      .withRegularShape(2)
      .build();
    const placements: TilePlacement[] = [];
    for (const coord of board.shape.allCoords()) {
      if (coord.r === 0) {
        if (coord.q === 2) {
          continue; // leave leading cell empty
        }
        placements.push({ q: coord.q, r: 0, value: centerRowValues[coord.q] });
        continue;
      }
      const residue = (((coord.q - coord.r) % 3) + 3) % 3;
      placements.push({ q: coord.q, r: coord.r, value: palette[residue] });
    }
    return this.givenBoardWithTiles(placements, { nextSpawnValues: [256] });
  }

  public whenSliding(direction: HexDirection): this {
    this.lastOutcome = this.requireEngine().applyMove({ direction });
    return this;
  }

  public whenUndoing(): this {
    this.lastOutcome = this.requireEngine().undo();
    return this;
  }

  public whenRedoing(): this {
    this.lastOutcome = this.requireEngine().redo();
    return this;
  }

  // --- Observable getters ---

  public get boardCellCount(): number {
    return this.requireEngine().getState().board.cellCount;
  }

  public get occupiedCount(): number {
    return this.requireEngine().getState().board.occupiedCount;
  }

  public get score(): number {
    return this.requireEngine().getState().score;
  }

  public get moveCount(): number {
    return this.requireEngine().getState().moveCount;
  }

  public get status(): GameStatus {
    return this.requireEngine().getState().status;
  }

  public get highestTile(): number {
    return this.requireEngine().getState().highestTile;
  }

  public get lastMilestoneReached(): number | null {
    return this.requireEngine().getState().lastMilestoneReached;
  }

  public get lastSpawnedKey(): string | null {
    return this.requireEngine().getState().lastSpawnedKey;
  }

  public get canUndo(): boolean {
    return this.requireEngine().canUndo();
  }

  public get undoCount(): number {
    return this.requireEngine().undoCount;
  }

  public get lastSucceeded(): boolean {
    return this.lastOutcome?.success ?? false;
  }

  public get lastPointsEarned(): number {
    return this.lastOutcome?.scoreResult?.pointsEarned ?? 0;
  }

  public get lastEventTypes(): readonly string[] {
    return (this.lastOutcome?.events ?? []).map((e) => e.type);
  }

  public get lastEvents() {
    return this.lastOutcome?.events ?? [];
  }

  public lastMergeEventPayload(): Readonly<Record<string, unknown>> | undefined {
    return this.lastEvents.find((event) => event.type === MERGE_EVENT_TYPES.TILES_MERGED)?.payload;
  }

  public get randomSnapshot(): number {
    return this.random?.snapshot() ?? -1;
  }

  public tileValueAt(q: number, r: number): number | undefined {
    return this.requireEngine().getState().board.getCell(new HexCoord(q, r))?.value;
  }

  public boardSnapshot(): Readonly<Record<string, number>> {
    const entries: Record<string, number> = {};
    for (const cell of this.requireEngine().getState().board.getOccupiedCells()) {
      entries[cell.coord.key] = cell.content.value;
    }
    return entries;
  }

  public progressSummary(): {
    readonly score: number;
    readonly isGoalCompleted: boolean;
    readonly stars: number | undefined;
  } {
    const model = new HexaMergeProgressModel<HexCoord, HexDirection>();
    const state = this.requireEngine().getState();
    return {
      score: model.extractScore(state),
      isGoalCompleted: model.isGoalCompleted(),
      stars: model.calculateStars(),
    };
  }

  private requireEngine() {
    if (!this.engine) {
      throw new Error('HexaMergeTestAPI: session not initialized.');
    }
    return this.engine;
  }
}

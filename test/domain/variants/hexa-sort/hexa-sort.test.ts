import { BoardBuilder } from '../../../../src/domain/board/board-builder';
import { GameEngine } from '../../../../src/domain/engine/game-engine';
import { PredefinedPieceSource } from '../../../../src/domain/pieces/predefined-piece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../../src/domain/topology/hex-geometry-factory';
import {
  ColorStack,
  HEXA_SORT_CLEAR_THRESHOLD,
  HEXA_SORT_LEVELS,
  HexaSortPieceSource,
  HexaSortProgressModel,
  HexaSortRules,
  HexaSortScoringPolicy,
  HexaSortVariantFactory,
  SORT_EVENT_TYPES,
  type HexaSortColor,
  type SortMove,
  type SortState,
} from '../../../../src/domain/variants/hexa-sort';

function createEmptyBoard(radius = 2) {
  const geometryFactory = new HexGeometryFactory();
  return BoardBuilder.fromFactory<ColorStack, HexCoord, HexDirection>(geometryFactory)
    .withRegularShape(radius)
    .build();
}

function stackOf(...tiles: HexaSortColor[]): ColorStack {
  return ColorStack.of(tiles);
}

function createManualState(params: {
  entries?: readonly [HexCoord, ColorStack][];
  currentStack: ColorStack;
  goalsCompleted?: number;
  goalTarget?: number;
  clearThreshold?: number;
  levelNumber?: number;
  score?: number;
  moveCount?: number;
}): SortState<HexCoord, HexDirection> {
  let board = createEmptyBoard(2);
  if (params.entries && params.entries.length > 0) {
    board = board.setCells(params.entries);
  }
  return Object.freeze({
    board,
    currentStack: params.currentStack,
    goalsCompleted: params.goalsCompleted ?? 0,
    goalTarget: params.goalTarget ?? 3,
    clearThreshold: params.clearThreshold ?? HEXA_SORT_CLEAR_THRESHOLD,
    levelNumber: params.levelNumber ?? 1,
    score: params.score ?? 0,
    moveCount: params.moveCount ?? 0,
    status: GameStatus.PLAYING,
    lastPlacedCoord: null,
    lastCascadeDepth: 0,
    lastTilesTransferred: 0,
    lastStacksCleared: 0,
    totalStacksCleared: params.goalsCompleted ?? 0,
    clearedStackCoords: Object.freeze([]),
  });
}

describe('Hexa Sort domain', () => {
  describe('ColorStack value object', () => {
    it('should_report_top_color_and_top_run_length_when_stack_has_mixed_colors', () => {
      const stack = stackOf('amber', 'amber', 'emerald', 'rose', 'rose', 'rose');

      expect(stack.height).toBe(6);
      expect(stack.topColor()).toBe('rose');
      expect(stack.topRunLength()).toBe(3);
      expect(stack.isEmpty()).toBe(false);
    });

    it('should_pop_top_run_and_preserve_lower_tiles_immutably', () => {
      const original = stackOf('amber', 'emerald', 'emerald');
      const { popped, remaining } = original.popTopRun();

      expect(popped).toEqual(['emerald', 'emerald']);
      expect(remaining.tiles).toEqual(['amber']);
      expect(original.tiles).toEqual(['amber', 'emerald', 'emerald']);
    });

    it('should_push_tiles_on_top_without_mutating_original_stack', () => {
      const original = stackOf('cyan', 'cyan');
      const updated = original.pushTiles(['cyan', 'cyan', 'cyan']);

      expect(original.height).toBe(2);
      expect(updated.height).toBe(5);
      expect(updated.topRunLength()).toBe(5);
    });
  });

  describe('HexaSortRules and CascadeResolverService', () => {
    it('should_reject_move_when_target_cell_is_occupied_or_out_of_bounds', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('cyan', 'cyan')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const state = createManualState({
        entries: [[new HexCoord(0, 0), stackOf('rose', 'rose')]],
        currentStack: stackOf('amber', 'amber'),
      });

      expect(rules.isValidMove(state, { target: new HexCoord(0, 0) })).toBe(false);
      expect(rules.isValidMove(state, { target: new HexCoord(5, 5) })).toBe(false);
      expect(rules.isValidMove(state, { target: new HexCoord(1, 0) })).toBe(true);
    });

    it('should_place_offered_stack_and_draw_next_stack_when_cell_is_empty', () => {
      const nextStack = stackOf('violet', 'violet');
      const pieceSource = new PredefinedPieceSource([nextStack]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const state = createManualState({
        currentStack: stackOf('cyan', 'cyan'),
      });

      const applied = rules.applyMove(state, { target: new HexCoord(0, 0) });

      expect(applied.board.getCell(new HexCoord(0, 0))?.tiles).toEqual(['cyan', 'cyan']);
      expect(applied.currentStack.tiles).toEqual(['violet', 'violet']);
      expect(applied.lastPlacedCoord?.key).toBe(new HexCoord(0, 0).key);
    });

    it('should_transfer_matching_top_color_toward_larger_adjacent_stack', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('amber')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const state = createManualState({
        entries: [[new HexCoord(0, 0), stackOf('cyan', 'cyan', 'cyan', 'cyan')]],
        currentStack: stackOf('cyan', 'cyan'),
      });

      const applied = rules.applyMove(state, { target: new HexCoord(1, 0) });
      const resolved = rules.resolve(applied);

      expect(resolved.nextState.board.getCell(new HexCoord(0, 0))?.tiles).toEqual([
        'cyan',
        'cyan',
        'cyan',
        'cyan',
        'cyan',
        'cyan',
      ]);
      expect(resolved.nextState.board.isEmpty(new HexCoord(1, 0))).toBe(true);
      expect(resolved.nextState.lastTilesTransferred).toBe(2);
      expect(resolved.events.some((e) => e.type === SORT_EVENT_TYPES.CASCADE_TRANSFER)).toBe(true);
    });

    it('should_transfer_toward_newly_placed_stack_when_adjacent_counts_tie', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('amber')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const existingCoord = new HexCoord(0, 0);
      const newlyPlacedCoord = new HexCoord(1, 0);

      const state = createManualState({
        entries: [[existingCoord, stackOf('rose', 'rose', 'rose')]],
        currentStack: stackOf('rose', 'rose', 'rose'),
      });

      const applied = rules.applyMove(state, { target: newlyPlacedCoord });
      const resolved = rules.resolve(applied);

      expect(resolved.nextState.board.getCell(newlyPlacedCoord)?.tiles).toEqual([
        'rose',
        'rose',
        'rose',
        'rose',
        'rose',
        'rose',
      ]);
      expect(resolved.nextState.board.isEmpty(existingCoord)).toBe(true);
    });

    it('should_cascade_transfers_across_exposed_colors_until_equilibrium', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('blue')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      // (0,0) has [emerald, emerald, rose, rose]
      // (-1,0) has [emerald, emerald, emerald]
      // Placing [rose, rose, rose] at (1,0):
      // Step 1: rose (2) from (0,0) moves to (1,0) -> (1,0) has 5 rose, (0,0) exposes 2 emerald
      // Step 2: emerald (2) from (0,0) moves to (-1,0) (3 emerald) -> (-1,0) has 5 emerald, (0,0) empty
      const state = createManualState({
        entries: [
          [new HexCoord(-1, 0), stackOf('emerald', 'emerald', 'emerald')],
          [new HexCoord(0, 0), stackOf('emerald', 'emerald', 'rose', 'rose')],
        ],
        currentStack: stackOf('rose', 'rose', 'rose'),
      });

      const applied = rules.applyMove(state, { target: new HexCoord(1, 0) });
      const resolved = rules.resolve(applied);

      expect(resolved.nextState.board.getCell(new HexCoord(1, 0))?.tiles).toEqual([
        'rose',
        'rose',
        'rose',
        'rose',
        'rose',
      ]);
      expect(resolved.nextState.board.getCell(new HexCoord(-1, 0))?.tiles).toEqual([
        'emerald',
        'emerald',
        'emerald',
        'emerald',
        'emerald',
      ]);
      expect(resolved.nextState.board.isEmpty(new HexCoord(0, 0))).toBe(true);
      expect(resolved.nextState.lastCascadeDepth).toBeGreaterThanOrEqual(2);
    });

    it('should_clear_top_run_of_ten_or_more_and_increment_goal_preserving_lower_tiles', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('blue')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const sixCyan = Array.from({ length: 6 }, () => 'cyan' as const);
      const fourCyan = Array.from({ length: 4 }, () => 'cyan' as const);

      const state = createManualState({
        entries: [[new HexCoord(0, 0), ColorStack.of(['amber', 'amber', ...sixCyan])]],
        currentStack: ColorStack.of(fourCyan),
        goalTarget: 3,
      });

      const applied = rules.applyMove(state, { target: new HexCoord(1, 0) });
      const resolved = rules.resolve(applied);

      expect(HEXA_SORT_CLEAR_THRESHOLD).toBe(10);
      expect(resolved.nextState.goalsCompleted).toBe(1);
      expect(resolved.nextState.lastStacksCleared).toBe(1);
      expect(resolved.nextState.board.getCell(new HexCoord(0, 0))?.tiles).toEqual(['amber', 'amber']);
      expect(resolved.events.some((e) => e.type === SORT_EVENT_TYPES.STACK_CLEARED)).toBe(true);
    });

    it('should_transition_to_won_when_goals_completed_reaches_level_target', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('blue')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const state = createManualState({
        entries: [
          [new HexCoord(0, 0), ColorStack.of(Array.from({ length: 6 }, () => 'emerald' as const))],
        ],
        currentStack: ColorStack.of(Array.from({ length: 4 }, () => 'emerald' as const)),
        goalsCompleted: 2,
        goalTarget: 3,
      });

      const applied = rules.applyMove(state, { target: new HexCoord(1, 0) });
      const resolved = rules.resolve(applied);

      expect(resolved.nextState.goalsCompleted).toBe(3);
      expect(rules.evaluateStatus(resolved.nextState)).toBe(GameStatus.WON);
    });

    it('should_transition_to_lost_when_board_is_full_and_goal_not_met', () => {
      const pieceSource = new PredefinedPieceSource([stackOf('violet')]);
      const rules = new HexaSortRules<HexCoord, HexDirection>({ pieceSource });
      const emptyBoard = createEmptyBoard(2);
      const allCoords = [...emptyBoard.getEmptyCoords()];
      const lastCoord = allCoords.pop()!;
      // Proper 3-coloring of a hex grid: (q - r) mod 3 guarantees no two adjacent cells share a color
      const palette: readonly HexaSortColor[] = ['cyan', 'amber', 'emerald'];

      const entries: [HexCoord, ColorStack][] = allCoords.map((coord) => {
        const colorIndex = (((coord.q - coord.r) % 3) + 3) % 3;
        return [coord, stackOf(palette[colorIndex])];
      });

      const state = createManualState({
        entries,
        currentStack: stackOf('violet'),
        goalsCompleted: 0,
        goalTarget: 5,
      });

      const applied = rules.applyMove(state, { target: lastCoord });
      const resolved = rules.resolve(applied);

      expect(resolved.nextState.board.isFull()).toBe(true);
      expect(rules.hasValidMoves(resolved.nextState)).toBe(false);
      expect(rules.evaluateStatus(resolved.nextState)).toBe(GameStatus.LOST);
    });
  });

  describe('HexaSortScoringPolicy and HexaSortProgressModel', () => {
    it('should_score_transferred_tiles_cleared_stacks_and_cascade_bonus', () => {
      const scoring = new HexaSortScoringPolicy<HexCoord, HexDirection>();
      const before = createManualState({ currentStack: stackOf('cyan') });
      const after: SortState<HexCoord, HexDirection> = {
        ...before,
        lastTilesTransferred: 4,
        lastStacksCleared: 1,
        lastCascadeDepth: 3,
      };

      const result = scoring.calculateTurnScore({
        beforeState: before,
        afterState: after,
        events: [],
        moveNumber: 1,
      });

      // 4 * 5 + 1 * 100 + (3 - 1) * 25 = 20 + 100 + 50 = 170
      expect(result.pointsEarned).toBe(170);
      expect(result.newTotalScore).toBe(170);
    });

    it('should_report_goal_completion_and_no_stars_for_sort_progress', () => {
      const progress = new HexaSortProgressModel<HexCoord, HexDirection>();
      const playing = createManualState({
        currentStack: stackOf('cyan'),
        goalsCompleted: 1,
        goalTarget: 3,
        score: 120,
      });
      const won: SortState<HexCoord, HexDirection> = {
        ...playing,
        goalsCompleted: 3,
        status: GameStatus.WON,
      };

      expect(progress.extractScore(playing)).toBe(120);
      expect(progress.isGoalCompleted(playing)).toBe(false);
      expect(progress.isGoalCompleted(won)).toBe(true);
      expect(progress.calculateStars(won)).toBeUndefined();
    });
  });

  describe('HexaSortPieceSource, 10 levels, and Memento Undo/Redo', () => {
    it('should_produce_identical_stack_sequence_when_same_seed_is_used', () => {
      const level = HEXA_SORT_LEVELS[0];
      const sourceA = new HexaSortPieceSource(level, new SeededRandom(level.seed));
      const sourceB = new HexaSortPieceSource(level, new SeededRandom(level.seed));

      for (let i = 0; i < 10; i += 1) {
        const stackA = sourceA.next();
        const stackB = sourceB.next();
        expect(stackA.tiles).toEqual(stackB.tiles);
        expect(stackA.height).toBeGreaterThanOrEqual(level.minHeight);
        expect(stackA.height).toBeLessThanOrEqual(level.maxHeight);
        for (const tile of stackA.tiles) {
          expect(level.colors).toContain(tile);
        }
      }
    });

    it('should_provide_ten_progressive_sort_levels_with_holes_rising_thresholds_and_valid_initial_stacks', () => {
      expect(HEXA_SORT_LEVELS.length).toBeGreaterThanOrEqual(10);

      HEXA_SORT_LEVELS.forEach((level, idx) => {
        const threshold = level.clearThreshold ?? HEXA_SORT_CLEAR_THRESHOLD;
        expect(level.levelNumber).toBe(idx + 1);
        expect(level.clearedStacks).toBeGreaterThanOrEqual(1);
        expect(level.colors.length).toBeGreaterThanOrEqual(4);
        expect(new Set(level.colors).size).toBe(level.colors.length);
        expect(level.minHeight).toBeGreaterThanOrEqual(1);
        expect(level.maxHeight).toBeGreaterThanOrEqual(level.minHeight);
        expect(level.maxHeight).toBeLessThan(threshold);
        expect(level.maxSegmentsPerStack).toBeGreaterThanOrEqual(3);

        const factory = new HexaSortVariantFactory({ level });
        const shape = factory.createBoardShape();
        for (const preset of level.initialStacks ?? []) {
          expect(shape.contains(new HexCoord(preset.q, preset.r))).toBe(true);
        }
      });

      // Progressive board holes: level 1 has 19 cells, later levels introduce holes
      const level1Shape = new HexaSortVariantFactory({ level: HEXA_SORT_LEVELS[0] }).createBoardShape();
      const level2Shape = new HexaSortVariantFactory({ level: HEXA_SORT_LEVELS[1] }).createBoardShape();
      const level10Shape = new HexaSortVariantFactory({
        level: HEXA_SORT_LEVELS[HEXA_SORT_LEVELS.length - 1],
      }).createBoardShape();
      expect(level1Shape.cellCount).toBe(19);
      expect(level2Shape.cellCount).toBeLessThan(19);
      expect(level10Shape.cellCount).toBeLessThan(level2Shape.cellCount);

      // Progressive clearThreshold: rises from 10 in level 1 to 15 in level 10
      expect(HEXA_SORT_LEVELS[0].clearThreshold ?? HEXA_SORT_CLEAR_THRESHOLD).toBe(10);
      expect(HEXA_SORT_LEVELS[HEXA_SORT_LEVELS.length - 1].clearThreshold).toBe(15);

      // Early and late levels include pre-placed starting stacks
      expect(HEXA_SORT_LEVELS[0].initialStacks?.length ?? 0).toBeGreaterThan(0);
      expect(HEXA_SORT_LEVELS[HEXA_SORT_LEVELS.length - 1].initialStacks?.length ?? 0).toBeGreaterThan(0);
    });

    it('should_require_level_clear_threshold_before_clearing_top_run_when_level_threshold_exceeds_ten', () => {
      // Given: a level with clearThreshold = 12 and a pre-placed stack of 7 rose tiles
      const level = {
        ...HEXA_SORT_LEVELS[0],
        clearThreshold: 12,
        boardCells: undefined,
        initialStacks: Object.freeze([
          {
            q: 1,
            r: 0,
            tiles: Object.freeze([
              'rose',
              'rose',
              'rose',
              'rose',
              'rose',
              'rose',
              'rose',
            ] as const),
          },
        ]),
      };
      const factory = new HexaSortVariantFactory({ level });
      const pieces = new PredefinedPieceSource<ColorStack>([
        stackOf('rose', 'rose', 'rose'), // 7 + 3 = 10 (< 12 -> must NOT clear)
        stackOf('rose', 'rose'), // 10 + 2 = 12 (>= 12 -> MUST clear)
        stackOf('blue', 'blue'),
      ]);
      const rules = factory.createRules(new SeededRandom(1), pieces);
      const engine = new GameEngine<ColorStack, SortMove<HexCoord>, SortState<HexCoord, HexDirection>>({
        rules,
        scoring: factory.createScoringPolicy(),
        random: new SeededRandom(1),
        undoLimit: factory.createUndoLimit(),
      });
      engine.start(factory.createInitialState(pieces));

      expect(engine.getState().clearThreshold).toBe(12);

      // When: placing 3 rose tiles adjacent to 7 rose tiles -> total 10 (< 12)
      const firstMove = engine.applyMove({ target: new HexCoord(0, 0) });

      // Then: transferred into 10-tile stack, NOT cleared yet
      expect(firstMove.success).toBe(true);
      expect(engine.getState().goalsCompleted).toBe(0);
      expect(engine.getState().board.getCell(new HexCoord(1, 0))?.topRunLength()).toBe(10);

      // When: placing 2 more rose tiles adjacent -> total 12 (>= 12)
      const secondMove = engine.applyMove({ target: new HexCoord(0, 0) });

      // Then: stack clears at threshold 12
      expect(secondMove.success).toBe(true);
      expect(engine.getState().goalsCompleted).toBe(1);
      expect(engine.getState().board.isEmpty(new HexCoord(1, 0))).toBe(true);
    });

    it('should_reject_placement_on_board_hole_when_level_defines_custom_board_cells', () => {
      // Given: Level 2 has a hole at (0, 0)
      const level = HEXA_SORT_LEVELS[1];
      const factory = new HexaSortVariantFactory({ level });
      const random = new SeededRandom(level.seed);
      const pieceSource = factory.createPieceSource(random);
      const engine = new GameEngine<ColorStack, SortMove<HexCoord>, SortState<HexCoord, HexDirection>>({
        rules: factory.createRules(random, pieceSource),
        scoring: factory.createScoringPolicy(),
        random,
        undoLimit: factory.createUndoLimit(),
      });
      engine.start(factory.createInitialState(pieceSource));

      // When: attempting to place on the center hole (0, 0)
      const outcome = engine.applyMove({ target: new HexCoord(0, 0) });

      // Then: move is rejected
      expect(outcome.success).toBe(false);
    });

    it('should_allow_only_one_undo_step_via_memento_single_move_limit', () => {
      const level = HEXA_SORT_LEVELS[0];
      const factory = new HexaSortVariantFactory({ level });
      const random = new SeededRandom(level.seed);
      const pieceSource = factory.createPieceSource(random);
      const engine = new GameEngine<ColorStack, SortMove<HexCoord>, SortState<HexCoord, HexDirection>>({
        rules: factory.createRules(random, pieceSource),
        scoring: factory.createScoringPolicy(),
        random,
        undoLimit: factory.createUndoLimit(),
      });

      const initialState = factory.createInitialState(pieceSource);
      engine.start(initialState);

      const move1 = engine.applyMove({ target: new HexCoord(0, 0) });
      expect(move1.success).toBe(true);
      const offerBeforeMove2 = engine.getState().currentStack.tiles;

      const move2 = engine.applyMove({ target: new HexCoord(2, 0) });
      expect(move2.success).toBe(true);
      expect(engine.canUndo()).toBe(true);

      // Single undo restores move 2
      const undo1 = engine.undo();
      expect(undo1.success).toBe(true);
      expect(engine.getState().board.isEmpty(new HexCoord(2, 0))).toBe(true);
      expect(engine.getState().currentStack.tiles).toEqual(offerBeforeMove2);

      // Second undo is rejected because UndoLimit.singleMove() retains only 1 memento
      expect(engine.canUndo()).toBe(false);
      const undo2 = engine.undo();
      expect(undo2.success).toBe(false);
    });
  });
});

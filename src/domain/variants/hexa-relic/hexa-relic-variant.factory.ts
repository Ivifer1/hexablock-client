import { HexBoard } from '../../board/hex-board';
import { GameEngine } from '../../engine/game-engine';
import { UndoLimit } from '../../engine/undo-limit';
import { takeBatch, type IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import { SeededRandom } from '../../random/seeded-random';
import { GameStatus } from '../../rules/game-status';
import { LevelCompletionProgressModel } from '../../rules/level-completion-progress.model';
import type { IGameRules } from '../../rules/igame-rules';
import type { IGameVariantFactory } from '../../rules/igame-variant-factory';
import type { IProgressModel } from '../../rules/iprogress-model';
import type { IScoringPolicy } from '../../rules/iscoring-policy';
import type { IBoardShape } from '../../topology/board-shape';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { HexGeometryFactory } from '../../topology/hex-geometry-factory';
import type { ITopology } from '../../topology/itopology';
import { PowerUpInventory } from '../../powerups';
import {
  BOARD_SHAPE_COUNT,
  BOSS_BLUEPRINT_COUNT,
  buildBlindForStage,
  buildBoardShapeForLevel,
} from './hexa-relic-blinds';
import { RELIC_POWERUP_IDS } from './hexa-relic-powerups';
import {
  clearBoardForBlind,
  HexaRelicRules,
} from './hexa-relic-rules';
import { createHexaRelicScoringPolicy } from './hexa-relic-scoring.policy';
import { HexaRelicTileSource } from './hexa-relic-tile-source';
import {
  HAND_SIZE,
  type HexaRelicCell,
  type HexaRelicMove,
  type HexaRelicState,
  type RelicPatternKey,
  type RelicTile,
} from './hexa-relic-types';

const DEFAULT_SEED = 42;

export interface HexaRelicSessionBundle {
  readonly engine: GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>;
  readonly initialState: HexaRelicState;
}

const INITIAL_PATTERN_LEVELS: Readonly<Record<RelicPatternKey, number>> = Object.freeze({
  flower: 1,
  trident: 1,
  diamond: 1,
  chain: 1,
  prisma: 1,
  line: 1,
  triangle: 1,
  pair: 1,
  high_tile: 1,
});

/**
 * HexaRelicVariantFactory (GoF Abstract Factory implementing IGameVariantFactory)
 *
 * Produces the coherent Hexa Relic roguelike family:
 * - Dynamic hex board shapes per stage and boss blueprints.
 * - HexaRelicRules with pattern detection, shop transitions, and power-ups.
 * - CompositeScoringPolicy aggregating relic modifiers.
 * - HexaRelicTileSource (seeded IPieceSource<RelicTile>).
 * - UndoLimit.disabled() and LevelCompletionProgressModel (blind completion).
 */
export class HexaRelicVariantFactory
  implements
    IGameVariantFactory<
      HexaRelicCell,
      HexaRelicMove,
      HexaRelicState,
      RelicTile,
      HexCoord,
      HexDirection
    >
{
  private readonly geometryFactory = new HexGeometryFactory();
  private readonly defaultShapeIndex: number;

  public constructor(defaultShapeIndex = 0) {
    this.defaultShapeIndex = defaultShapeIndex;
  }

  public createBoardShape(): IBoardShape<HexCoord> {
    return buildBoardShapeForLevel(this.defaultShapeIndex);
  }

  public createTopology(): ITopology<HexCoord, HexDirection> {
    return this.geometryFactory.createTopology();
  }

  public createRules(
    random?: IRandom,
  ): IGameRules<HexaRelicCell, HexaRelicMove, HexaRelicState> {
    return new HexaRelicRules(random ?? new SeededRandom(DEFAULT_SEED));
  }

  public createScoringPolicy(): IScoringPolicy<HexaRelicState> {
    return createHexaRelicScoringPolicy();
  }

  public createPieceSource(random?: IRandom): IPieceSource<RelicTile> {
    return new HexaRelicTileSource(random ?? new SeededRandom(DEFAULT_SEED));
  }

  public createUndoLimit(): UndoLimit {
    return UndoLimit.disabled();
  }

  public createProgressModel(): IProgressModel<HexaRelicState> {
    return new LevelCompletionProgressModel<HexaRelicState>({
      isGoalCompleted: (state) =>
        state.phase === 'SHOP' || state.roundScore >= state.blind.targetScore,
    });
  }

  public createInitialState(random?: IRandom): HexaRelicState {
    const resolvedRandom = random ?? new SeededRandom(DEFAULT_SEED);
    const levelBossIndex = resolvedRandom.nextInt(0, BOSS_BLUEPRINT_COUNT - 1);
    const levelShapeIndex = resolvedRandom.nextInt(0, BOARD_SHAPE_COUNT - 1);
    const blind = buildBlindForStage(0, levelBossIndex);
    const rawBoard = new HexBoard<HexaRelicCell>(buildBoardShapeForLevel(levelShapeIndex));
    const board = clearBoardForBlind(rawBoard, blind);
    const hand = takeBatch(this.createPieceSource(resolvedRandom), HAND_SIZE);

    return Object.freeze({
      board,
      score: 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      phase: 'PLAYING',
      stageIndex: 0,
      levelBossIndex,
      levelShapeIndex,
      blind,
      roundScore: 0,
      handsRemaining: blind.maxHands,
      discardsRemaining: blind.maxDiscards,
      coins: 3,
      hand,
      equippedRelicIds: Object.freeze(['tri_geom']),
      patternLevels: INITIAL_PATTERN_LEVELS,
      powerUps: PowerUpInventory.create({
        [RELIC_POWERUP_IDS.WILD_PAINT]: 2,
        [RELIC_POWERUP_IDS.DOUBLE_HAND]: 1,
        [RELIC_POWERUP_IDS.FROST_BREAKER]: 1,
        [RELIC_POWERUP_IDS.SHUFFLE_HAND]: 1,
      }),
      doubleNextHand: false,
      shop: null,
      lastHand: null,
      tileSequence: HAND_SIZE,
    });
  }

  public createSession(seed = DEFAULT_SEED): HexaRelicSessionBundle {
    const random: IRandom = new SeededRandom(seed);
    const engine = new GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>({
      rules: this.createRules(random),
      scoring: this.createScoringPolicy(),
      random,
      undoLimit: this.createUndoLimit(),
    });
    const initialState = this.createInitialState(random);

    engine.start(initialState);
    return { engine, initialState };
  }
}

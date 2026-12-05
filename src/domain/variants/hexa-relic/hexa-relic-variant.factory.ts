import { HexBoard } from '../../board/hex-board';
import { GameEngine } from '../../engine/game-engine';
import { PowerUpInventory } from '../../powerups';
import type { IRandom } from '../../random/irandom';
import { SeededRandom } from '../../random/seeded-random';
import { GameStatus } from '../../rules/game-status';
import { BoardShape } from '../../topology/board-shape';
import { buildBlindForStage } from './hexa-relic-blinds';
import { RELIC_POWERUP_IDS } from './hexa-relic-powerups';
import {
  clearBoardForBlind,
  generateRelicTile,
  HexaRelicRules,
} from './hexa-relic-rules';
import { createHexaRelicScoringPolicy } from './hexa-relic-scoring.policy';
import {
  BOARD_RADIUS,
  HAND_SIZE,
  type HexaRelicCell,
  type HexaRelicMove,
  type HexaRelicState,
  type RelicPatternKey,
  type RelicTile,
} from './hexa-relic-types';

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

export class HexaRelicVariantFactory {
  public createSession(seed = 42): HexaRelicSessionBundle {
    const random: IRandom = new SeededRandom(seed);
    const rules = new HexaRelicRules(random);
    const scoring = createHexaRelicScoringPolicy();
    const engine = new GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>({
      rules,
      scoring,
      random,
    });

    const blind = buildBlindForStage(0);
    const rawBoard = new HexBoard<HexaRelicCell>(BoardShape.hexagonal(BOARD_RADIUS));
    const board = clearBoardForBlind(rawBoard, blind);

    const hand: RelicTile[] = [];
    for (let i = 1; i <= HAND_SIZE; i += 1) {
      hand.push(generateRelicTile(random, i));
    }

    const initialState: HexaRelicState = Object.freeze({
      board,
      score: 0,
      moveCount: 0,
      status: GameStatus.PLAYING,
      phase: 'PLAYING',
      stageIndex: 0,
      blind,
      roundScore: 0,
      handsRemaining: blind.maxHands,
      discardsRemaining: blind.maxDiscards,
      coins: 5,
      hand: Object.freeze(hand),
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

    engine.start(initialState);
    return { engine, initialState };
  }
}

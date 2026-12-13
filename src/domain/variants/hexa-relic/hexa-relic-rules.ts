import { HexBoard } from '../../board/hex-board';
import type { IBoard } from '../../board/iboard';
import {
  BlockedCellsBoardModifier,
  type IPowerUp,
} from '../../powerups';
import type { IRandom } from '../../random/irandom';
import type { GameEvent } from '../../rules/game-event';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { ResolutionResult } from '../../rules/resolution-result';
import { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import { buildBlindForStage, buildBoardShapeForLevel } from './hexa-relic-blinds';
import { createRelicPowerUpRegistry } from './hexa-relic-powerups';
import {
  applyShopMove,
  generateShopState,
  isValidShopMove,
} from './hexa-relic-shop.service';
import {
  HEXA_RELIC_EVENT_TYPES,
  RELIC_PATTERNS,
  RELIC_TILE_COLORS,
  type CascadeStep,
  type DetectedPattern,
  type HexaRelicCell,
  type HexaRelicMove,
  type HexaRelicState,
  type LastHandSummary,
  type RelicBlindConfig,
  type RelicTile,
} from './hexa-relic-types';
import { detectBestRelicPattern } from './pattern-detector.service';
import { findRelicById } from './relic-catalog';

const TILE_VALUES = [10, 15, 20, 25] as const;

export function clearBoardForBlind(
  board: IBoard<HexaRelicCell, HexCoord, HexDirection>,
  blind: RelicBlindConfig,
): IBoard<HexaRelicCell, HexCoord, HexDirection> {
  const cleanBoard = board.clear();
  if (blind.frozenCoords.length === 0) {
    return cleanBoard;
  }
  const modifier = new BlockedCellsBoardModifier<HexaRelicCell, HexCoord, HexDirection>(
    blind.frozenCoords.map((fc) => new HexCoord(fc.q, fc.r)),
    () => Object.freeze({ frozen: true, pendingTile: null, handIndex: null }),
    `boss_blocked_${blind.tag}`,
  );
  return modifier.apply(cleanBoard);
}

export function generateRelicTile(random: IRandom, sequence: number): RelicTile {
  const color = RELIC_TILE_COLORS[random.nextInt(0, RELIC_TILE_COLORS.length - 1)];
  const value = TILE_VALUES[random.nextInt(0, TILE_VALUES.length - 1)];
  return Object.freeze({ id: `tile-${sequence}`, color, value, modifier: null });
}

function isHandIndexPlaced(state: HexaRelicState, handIndex: number): boolean {
  return state.board
    .getOccupiedCells()
    .some((entry) => entry.content.handIndex === handIndex);
}

function isForbiddenBasicPattern(state: HexaRelicState, key: DetectedPattern['key']): boolean {
  return state.blind.forbidBasicPatterns && (key === 'pair' || key === 'high_tile');
}

function evaluatePatternBase(
  state: HexaRelicState,
  match: DetectedPattern,
): { baseChips: number; baseMult: number; earnedCoins: number; level: number } {
  const level = state.patternLevels[match.key] ?? 1;
  if (isForbiddenBasicPattern(state, match.key)) {
    return { baseChips: 0, baseMult: 0, earnedCoins: 0, level };
  }
  const patDef = RELIC_PATTERNS[match.key];
  let baseChips = patDef.baseChips + (level - 1) * patDef.upgradeChips;
  let baseMult = patDef.baseMult + (level - 1) * patDef.upgradeMult;
  let earnedCoins = 0;

  for (const coord of match.coords) {
    const tile = state.board.getCell(coord)?.pendingTile;
    if (!tile) continue;
    if (state.blind.disabledColor !== tile.color) baseChips += tile.value;
    if (tile.modifier === 'gold') earnedCoins += 2;
    if (tile.modifier === 'crystal') baseMult = Number((baseMult * 1.5).toFixed(2));
  }
  return { baseChips, baseMult, earnedCoins, level };
}

function buildRelicEvalContext(
  state: HexaRelicState,
  match: DetectedPattern,
  handsRemaining: number,
  nextCoins: number,
) {
  const placedCount = state.board
    .getOccupiedCells()
    .filter((c) => Boolean(c.content.pendingTile)).length;
  const matchedColors: RelicTile['color'][] = [];
  const matchedValues: number[] = [];
  for (const coord of match.coords) {
    const tile = state.board.getCell(coord)?.pendingTile;
    if (tile) {
      matchedColors.push(tile.color);
      matchedValues.push(tile.value);
    }
  }
  return {
    patternKey: match.key,
    matchedCoords: match.coords,
    handsLeftAfter: handsRemaining,
    discardsRemaining: state.discardsRemaining,
    coins: nextCoins,
    distinctHandColors: new Set(state.hand.map((t) => t.color)).size,
    unplayedHandCount: Math.max(0, state.hand.length - placedCount),
    isBoss: state.blind.isBoss,
    matchedColors,
    matchedValues,
  };
}

interface CascadeInput {
  readonly state: HexaRelicState;
  readonly match: DetectedPattern;
  readonly baseChips: number;
  readonly baseMult: number;
  readonly handsRemaining: number;
  readonly nextCoins: number;
}

function applyDeltaToTotals(
  chips: number,
  mult: number,
  delta: { additivePoints?: number; additiveMultiplier?: number; multiplicativeMultiplier?: number },
): { chips: number; mult: number } {
  const nextChips = chips + (delta.additivePoints ?? 0);
  const addedMult = delta.additiveMultiplier
    ? Number((mult + delta.additiveMultiplier).toFixed(2))
    : mult;
  const nextMult = delta.multiplicativeMultiplier
    ? Number((addedMult * delta.multiplicativeMultiplier).toFixed(2))
    : addedMult;
  return { chips: nextChips, mult: nextMult };
}

function evaluateRelicsCascade(input: CascadeInput): {
  finalChips: number;
  finalMult: number;
  triggeredRelicIds: readonly string[];
  triggeredLabels: Readonly<Record<string, string>>;
  steps: readonly CascadeStep[];
} {
  const { state, match, handsRemaining, nextCoins } = input;
  let finalChips = input.baseChips;
  let finalMult = input.baseMult;
  const triggeredRelicIds: string[] = [];
  const triggeredLabels: Record<string, string> = {};
  const steps: CascadeStep[] = [
    Object.freeze({
      kind: 'PATTERN' as const,
      sourceId: match.key,
      label: RELIC_PATTERNS[match.key].name,
      chipsAfter: finalChips,
      multAfter: finalMult,
    }),
  ];
  const evalCtx = buildRelicEvalContext(state, match, handsRemaining, nextCoins);
  const relicIds = input.baseChips === 0 && input.baseMult === 0 ? [] : state.equippedRelicIds;

  for (const relicId of relicIds) {
    const delta = findRelicById(relicId)?.evaluateEffect(evalCtx);
    if (!delta) continue;
    triggeredRelicIds.push(relicId);
    const label = delta.label ?? '+';
    triggeredLabels[relicId] = label;
    const updated = applyDeltaToTotals(finalChips, finalMult, delta);
    finalChips = updated.chips;
    finalMult = updated.mult;
    steps.push(
      Object.freeze({
        kind: 'RELIC' as const,
        sourceId: relicId,
        label,
        chipsAfter: finalChips,
        multAfter: finalMult,
      }),
    );
  }

  if (state.doubleNextHand) {
    finalMult = Number((finalMult * 2).toFixed(2));
    triggeredLabels.__double = '×2 Mano';
  }

  return {
    finalChips,
    finalMult,
    triggeredRelicIds: Object.freeze(triggeredRelicIds),
    triggeredLabels: Object.freeze(triggeredLabels),
    steps: Object.freeze(steps),
  };
}

function consumePlayedTiles(
  state: HexaRelicState,
): { nextBoard: HexaRelicState['board']; nextHand: readonly RelicTile[] } {
  const used = new Set<number>();
  let nextBoard = state.board;
  for (const { coord, content } of state.board.getOccupiedCells()) {
    if (content.pendingTile && content.handIndex !== null) {
      used.add(content.handIndex);
      nextBoard = nextBoard.clearCell(coord);
    }
  }
  const nextHand = state.hand.filter((_, idx) => !used.has(idx));
  return { nextBoard, nextHand: Object.freeze(nextHand) };
}

export class HexaRelicRules
  implements IGameRules<HexaRelicCell, HexaRelicMove, HexaRelicState>
{
  private readonly powerUps: ReadonlyMap<
    string,
    IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>
  >;

  public constructor(private readonly random: IRandom) {
    this.powerUps = createRelicPowerUpRegistry(random);
  }

  public isValidMove(state: HexaRelicState, move: HexaRelicMove): boolean {
    if (state.status !== GameStatus.PLAYING) return false;
    return state.phase === 'PLAYING'
      ? this.isValidPlayingMove(state, move)
      : isValidShopMove(state, move);
  }

  public applyMove(state: HexaRelicState, move: HexaRelicMove): HexaRelicState {
    if (state.phase === 'SHOP') {
      return applyShopMove(
        state,
        move,
        this.random,
        (nextStage, shapeIdx, bossIdx) => {
          const nextBlind = buildBlindForStage(nextStage, bossIdx);
          const freshBoard = new HexBoard<HexaRelicCell>(
            buildBoardShapeForLevel(shapeIdx),
          );
          return clearBoardForBlind(freshBoard, nextBlind);
        },
        generateRelicTile,
      );
    }
    return this.applyPlayingMove(state, move);
  }

  public resolve(state: HexaRelicState): ResolutionResult<HexaRelicState> {
    const events: GameEvent[] = [];
    let nextState = state;
    if (state.lastHand && state.phase === 'PLAYING') {
      events.push({
        type: HEXA_RELIC_EVENT_TYPES.HAND_PLAYED,
        payload: { patternKey: state.lastHand.patternKey },
      });
      if (state.roundScore >= state.blind.targetScore) {
        const rewardCoins = 3 + state.handsRemaining;
        const nextShop = generateShopState(state.equippedRelicIds, this.random, rewardCoins);
        events.push({
          type: HEXA_RELIC_EVENT_TYPES.ROUND_CLEARED,
          payload: { stageIndex: state.stageIndex, rewardCoins },
        });
        nextState = Object.freeze({
          ...state,
          coins: state.coins + rewardCoins,
          phase: 'SHOP' as const,
          shop: nextShop,
        });
      }
    }
    return Object.freeze({ nextState, events: Object.freeze(events) });
  }

  public evaluateStatus(state: HexaRelicState): GameStatus {
    const outOfResources =
      state.phase === 'PLAYING' &&
      state.roundScore < state.blind.targetScore &&
      (state.handsRemaining <= 0 || state.hand.length < state.blind.minTilesToPlay);
    return outOfResources ? GameStatus.LOST : GameStatus.PLAYING;
  }

  public hasValidMoves(state: HexaRelicState): boolean {
    return (
      state.phase === 'SHOP' ||
      (state.handsRemaining > 0 && state.hand.length >= state.blind.minTilesToPlay)
    );
  }

  private canPlaceTile(state: HexaRelicState, handIndex: number, coord: HexCoord): boolean {
    const inBounds = handIndex >= 0 && handIndex < state.hand.length;
    if (!inBounds || isHandIndexPlaced(state, handIndex) || !state.board.hasCell(coord)) {
      return false;
    }
    return state.board.isEmpty(coord);
  }

  private canDiscardTile(state: HexaRelicState, handIndex: number): boolean {
    return (
      state.discardsRemaining > 0 &&
      handIndex >= 0 &&
      handIndex < state.hand.length &&
      !isHandIndexPlaced(state, handIndex)
    );
  }

  private canPlayCurrentHand(state: HexaRelicState): boolean {
    const placedCount = state.board
      .getOccupiedCells()
      .filter((e) => Boolean(e.content.pendingTile)).length;
    return (
      state.handsRemaining > 0 &&
      placedCount >= state.blind.minTilesToPlay &&
      detectBestRelicPattern(state.board) !== null
    );
  }

  private isValidPlayingMove(state: HexaRelicState, move: HexaRelicMove): boolean {
    switch (move.type) {
      case 'PLACE_TILE':
        return this.canPlaceTile(state, move.handIndex, move.coord);
      case 'RECALL_TILE':
        return Boolean(state.board.getCell(move.coord)?.pendingTile);
      case 'RECALL_ALL':
        return state.board.getOccupiedCells().some((e) => Boolean(e.content.pendingTile));
      case 'DISCARD_TILE':
        return this.canDiscardTile(state, move.handIndex);
      case 'PLAY_HAND':
        return this.canPlayCurrentHand(state);
      case 'USE_POWERUP':
        return Boolean(
          this.powerUps
            .get(move.powerUpId)
            ?.canActivate(state, { coord: move.coord, slotIndex: move.handIndex }),
        );
      default:
        return false;
    }
  }

  private applyPlayingMove(state: HexaRelicState, move: HexaRelicMove): HexaRelicState {
    if (move.type === 'PLACE_TILE') {
      const nextBoard = state.board.setCell(
        move.coord,
        Object.freeze({
          frozen: false,
          pendingTile: state.hand[move.handIndex],
          handIndex: move.handIndex,
        }),
      );
      return Object.freeze({ ...state, board: nextBoard, lastHand: null });
    }
    if (move.type === 'RECALL_TILE') {
      return Object.freeze({ ...state, board: state.board.clearCell(move.coord), lastHand: null });
    }
    if (move.type === 'RECALL_ALL') {
      let nextBoard = state.board;
      for (const { coord, content } of state.board.getOccupiedCells()) {
        if (content.pendingTile) nextBoard = nextBoard.clearCell(coord);
      }
      return Object.freeze({ ...state, board: nextBoard, lastHand: null });
    }
    if (move.type === 'DISCARD_TILE') {
      const nextSeq = state.tileSequence + 1;
      const replacement = generateRelicTile(this.random, nextSeq);
      const nextHand = state.hand.map((t, i) => (i === move.handIndex ? replacement : t));
      return Object.freeze({
        ...state,
        hand: Object.freeze(nextHand),
        discardsRemaining: state.discardsRemaining - 1,
        tileSequence: nextSeq,
        lastHand: null,
      });
    }
    if (move.type === 'USE_POWERUP') {
      const pu = this.powerUps.get(move.powerUpId)!;
      const res = pu.activate(state, { coord: move.coord, slotIndex: move.handIndex });
      return Object.freeze({ ...res.nextState, lastHand: null });
    }
    if (move.type === 'PLAY_HAND') return this.executePlayHand(state);
    return state;
  }

  private executePlayHand(state: HexaRelicState): HexaRelicState {
    const match = detectBestRelicPattern(state.board)!;
    const base = evaluatePatternBase(state, match);
    const handsRemaining = state.handsRemaining - 1;
    const nextCoins = state.coins + base.earnedCoins;
    const cascade = evaluateRelicsCascade({
      state,
      match,
      baseChips: base.baseChips,
      baseMult: base.baseMult,
      handsRemaining,
      nextCoins,
    });
    const totalPoints = Math.round(cascade.finalChips * cascade.finalMult);
    const nextRoundScore = state.roundScore + totalPoints;
    const { nextBoard, nextHand } = consumePlayedTiles(state);

    const summary: LastHandSummary = Object.freeze({
      patternKey: match.key,
      patternLevel: base.level,
      matchedCoords: match.coords,
      baseChips: base.baseChips,
      baseMult: base.baseMult,
      finalChips: cascade.finalChips,
      finalMult: cascade.finalMult,
      totalPoints,
      triggeredRelicIds: cascade.triggeredRelicIds,
      triggeredLabels: cascade.triggeredLabels,
      steps: cascade.steps,
    });

    return Object.freeze({
      ...state,
      board: nextBoard,
      moveCount: state.moveCount + 1,
      roundScore: nextRoundScore,
      handsRemaining,
      coins: nextCoins,
      hand: nextHand,
      doubleNextHand: false,
      phase: 'PLAYING',
      shop: null,
      lastHand: summary,
      tileSequence: state.tileSequence,
    });
  }
}

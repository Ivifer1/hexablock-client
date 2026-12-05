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
import { buildBlindForStage } from './hexa-relic-blinds';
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
  const color = RELIC_TILE_COLORS[random.nextInt(0, 3)];
  const value = TILE_VALUES[random.nextInt(0, TILE_VALUES.length - 1)];
  return Object.freeze({ id: `tile-${sequence}`, color, value, modifier: null });
}

function isHandIndexPlaced(state: HexaRelicState, handIndex: number): boolean {
  return state.board
    .getOccupiedCells()
    .some((entry) => entry.content.handIndex === handIndex);
}

function evaluatePatternBase(
  state: HexaRelicState,
  match: DetectedPattern,
): { baseChips: number; baseMult: number; earnedCoins: number; level: number } {
  const patDef = RELIC_PATTERNS[match.key];
  const level = state.patternLevels[match.key] ?? 1;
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

interface CascadeInput {
  readonly state: HexaRelicState;
  readonly match: DetectedPattern;
  readonly baseChips: number;
  readonly baseMult: number;
  readonly handsRemaining: number;
  readonly nextCoins: number;
}

function evaluateRelicsCascade(input: CascadeInput): {
  finalChips: number;
  finalMult: number;
  triggeredRelicIds: readonly string[];
  triggeredLabels: Readonly<Record<string, string>>;
} {
  const { state, match, handsRemaining, nextCoins } = input;
  let finalChips = input.baseChips;
  let finalMult = input.baseMult;
  const triggeredRelicIds: string[] = [];
  const triggeredLabels: Record<string, string> = {};
  const distinctHandColors = new Set(state.hand.map((t) => t.color)).size;

  for (const relicId of state.equippedRelicIds) {
    const relic = findRelicById(relicId);
    const delta = relic?.evaluateEffect({
      patternKey: match.key,
      matchedCoords: match.coords,
      handsLeftAfter: handsRemaining,
      coins: nextCoins,
      distinctHandColors,
    });
    if (!delta) continue;
    triggeredRelicIds.push(relicId);
    triggeredLabels[relicId] = delta.label ?? '+';
    if (delta.additivePoints) finalChips += delta.additivePoints;
    if (delta.additiveMultiplier) {
      finalMult = Number((finalMult + delta.additiveMultiplier).toFixed(2));
    }
    if (delta.multiplicativeMultiplier) {
      finalMult = Number((finalMult * delta.multiplicativeMultiplier).toFixed(2));
    }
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
  };
}

function clearPendingTilesAndRefill(
  state: HexaRelicState,
  random: IRandom,
): { nextBoard: HexaRelicState['board']; nextHand: readonly RelicTile[]; nextSeq: number } {
  const used = new Set<number>();
  let nextBoard = state.board;
  for (const { coord, content } of state.board.getOccupiedCells()) {
    if (content.pendingTile && content.handIndex !== null) {
      used.add(content.handIndex);
      nextBoard = nextBoard.clearCell(coord);
    }
  }
  let nextSeq = state.tileSequence;
  const nextHand = state.hand.map((tile, idx) => {
    if (!used.has(idx)) return tile;
    nextSeq += 1;
    return generateRelicTile(random, nextSeq);
  });
  return { nextBoard, nextHand: Object.freeze(nextHand), nextSeq };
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
        (s, nextStage) => clearBoardForBlind(s.board, buildBlindForStage(nextStage)),
        generateRelicTile,
      );
    }
    return this.applyPlayingMove(state, move);
  }

  public resolve(state: HexaRelicState): ResolutionResult<HexaRelicState> {
    const events: GameEvent[] = [];
    if (state.lastHand && state.phase === 'PLAYING') {
      events.push({
        type: HEXA_RELIC_EVENT_TYPES.HAND_PLAYED,
        payload: { patternKey: state.lastHand.patternKey },
      });
    }
    return Object.freeze({ nextState: state, events: Object.freeze(events) });
  }

  public evaluateStatus(state: HexaRelicState): GameStatus {
    const outOfHands =
      state.phase === 'PLAYING' &&
      state.handsRemaining <= 0 &&
      state.roundScore < state.blind.targetScore;
    return outOfHands ? GameStatus.LOST : GameStatus.PLAYING;
  }

  public hasValidMoves(state: HexaRelicState): boolean {
    return state.phase === 'SHOP' || state.handsRemaining > 0;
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
        return state.handsRemaining > 0 && detectBestRelicPattern(state.board) !== null;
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
    const { nextBoard, nextHand, nextSeq } = clearPendingTilesAndRefill(state, this.random);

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
    });

    const cleared = nextRoundScore >= state.blind.targetScore;
    const rewardCoins = cleared ? 4 + handsRemaining : 0;
    const nextShop = cleared
      ? generateShopState(state.equippedRelicIds, this.random, rewardCoins)
      : null;

    return Object.freeze({
      ...state,
      board: nextBoard,
      moveCount: state.moveCount + 1,
      roundScore: nextRoundScore,
      handsRemaining,
      coins: nextCoins + rewardCoins,
      hand: nextHand,
      doubleNextHand: false,
      phase: cleared ? 'SHOP' : 'PLAYING',
      shop: nextShop,
      lastHand: summary,
      tileSequence: nextSeq,
    });
  }
}

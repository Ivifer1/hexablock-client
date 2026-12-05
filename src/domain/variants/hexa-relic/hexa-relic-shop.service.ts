import type { IRandom } from '../../random/irandom';
import { buildBlindForStage } from './hexa-relic-blinds';
import {
  HAND_SIZE,
  MAX_EQUIPPED_RELICS,
  PATTERN_ORDER,
  RELIC_PATTERNS,
  SHOP_REROLL_COST,
  type HexaRelicMove,
  type HexaRelicState,
  type RelicShopState,
  type RelicTile,
  type ShopExtraOffer,
  type ShopRelicOffer,
} from './hexa-relic-types';
import { findRelicById, RELIC_CATALOG } from './relic-catalog';

function pickRandomDistinct<T>(
  items: readonly T[],
  count: number,
  random: IRandom,
): T[] {
  const pool = [...items];
  const result: T[] = [];
  while (pool.length > 0 && result.length < count) {
    const idx = random.nextInt(0, pool.length - 1);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

export function generateShopState(
  equippedRelicIds: readonly string[],
  random: IRandom,
  rewardCoins: number,
): RelicShopState {
  const owned = new Set(equippedRelicIds);
  const candidates = RELIC_CATALOG.filter((entry) => !owned.has(entry.id));
  const picked = pickRandomDistinct(candidates, 3, random);
  const relicOffers: ShopRelicOffer[] = picked.map((entry) =>
    Object.freeze({ relicId: entry.id, price: entry.price, sold: false }),
  );

  const upgradePool = PATTERN_ORDER.filter((k) => k !== 'high_tile');
  const pickedPatterns = pickRandomDistinct(upgradePool, 2, random);

  const extraOffers: ShopExtraOffer[] = pickedPatterns.map((patKey) => {
    const patDef = RELIC_PATTERNS[patKey];
    return Object.freeze({
      id: `up-${patKey}`,
      kind: 'PATTERN_UPGRADE' as const,
      targetKey: patKey,
      name: patDef.name,
      description: `+${patDef.upgradeChips} Base y +${patDef.upgradeMult} Mult permanente`,
      iconKey: patKey,
      accentColor: '#7C3AED',
      price: 6,
      sold: false,
    });
  });

  return Object.freeze({
    relicOffers: Object.freeze(relicOffers),
    extraOffers: Object.freeze(extraOffers),
    rerollCost: SHOP_REROLL_COST,
    lastRewardCoins: rewardCoins,
  });
}

function canSwapRelic(
  state: HexaRelicState,
  offerIndex: number,
  replaceSlotIndex: number,
): boolean {
  const offer = state.shop?.relicOffers[offerIndex];
  const targetId = state.equippedRelicIds[replaceSlotIndex];
  const target = targetId ? findRelicById(targetId) : undefined;
  return Boolean(offer && !offer.sold && target && state.coins + target.sellPrice >= offer.price);
}

function canBuyRelicOffer(state: HexaRelicState, offerIndex: number): boolean {
  const offer = state.shop?.relicOffers[offerIndex];
  const hasSlot = state.equippedRelicIds.length < MAX_EQUIPPED_RELICS;
  return Boolean(offer && !offer.sold && hasSlot && state.coins >= offer.price);
}

function canBuyExtraOffer(state: HexaRelicState, offerIndex: number): boolean {
  const extra = state.shop?.extraOffers[offerIndex];
  return Boolean(extra && !extra.sold && state.coins >= extra.price);
}

export function isValidShopMove(state: HexaRelicState, move: HexaRelicMove): boolean {
  const shop = state.shop;
  if (!shop) return false;
  switch (move.type) {
    case 'NEXT_ROUND':
      return true;
    case 'REROLL_SHOP':
      return state.coins >= shop.rerollCost;
    case 'SELL_RELIC':
      return move.slotIndex >= 0 && move.slotIndex < state.equippedRelicIds.length;
    case 'SWAP_RELIC':
      return canSwapRelic(state, move.offerIndex, move.replaceSlotIndex);
    case 'BUY_RELIC':
      return canBuyRelicOffer(state, move.offerIndex);
    case 'BUY_EXTRA':
      return canBuyExtraOffer(state, move.offerIndex);
    default:
      return false;
  }
}

function applyBuyExtra(state: HexaRelicState, offerIndex: number): HexaRelicState {
  const shop = state.shop!;
  const extra = shop.extraOffers[offerIndex];
  const nextExtras = shop.extraOffers.map((o, i) =>
    i === offerIndex ? Object.freeze({ ...o, sold: true }) : o,
  );
  const nextShop = Object.freeze({ ...shop, extraOffers: Object.freeze(nextExtras) });

  if (extra.kind === 'PATTERN_UPGRADE') {
    const patKey = extra.targetKey as keyof typeof state.patternLevels;
    return Object.freeze({
      ...state,
      coins: state.coins - extra.price,
      patternLevels: Object.freeze({
        ...state.patternLevels,
        [patKey]: (state.patternLevels[patKey] ?? 1) + 1,
      }),
      shop: nextShop,
    });
  }
  return Object.freeze({
    ...state,
    coins: state.coins - extra.price,
    powerUps: state.powerUps.add(extra.targetKey, 1),
    shop: nextShop,
  });
}

function applySwapRelic(
  state: HexaRelicState,
  offerIndex: number,
  replaceSlotIndex: number,
): HexaRelicState {
  const shop = state.shop!;
  const offer = shop.relicOffers[offerIndex];
  const refund = findRelicById(state.equippedRelicIds[replaceSlotIndex])?.sellPrice ?? 1;
  const nextEquipped = state.equippedRelicIds.map((id, i) =>
    i === replaceSlotIndex ? offer.relicId : id,
  );
  const nextOffers = shop.relicOffers.map((o, i) =>
    i === offerIndex ? Object.freeze({ ...o, sold: true }) : o,
  );
  return Object.freeze({
    ...state,
    coins: state.coins + refund - offer.price,
    equippedRelicIds: Object.freeze(nextEquipped),
    shop: Object.freeze({ ...shop, relicOffers: Object.freeze(nextOffers) }),
  });
}

export function applyShopMove(
  state: HexaRelicState,
  move: HexaRelicMove,
  random: IRandom,
  clearBoard: (s: HexaRelicState, nextStage: number) => HexaRelicState['board'],
  drawTile: (random: IRandom, seq: number) => RelicTile,
): HexaRelicState {
  const shop = state.shop!;
  if (move.type === 'BUY_RELIC') {
    const offer = shop.relicOffers[move.offerIndex];
    const nextOffers = shop.relicOffers.map((o, i) =>
      i === move.offerIndex ? Object.freeze({ ...o, sold: true }) : o,
    );
    return Object.freeze({
      ...state,
      coins: state.coins - offer.price,
      equippedRelicIds: Object.freeze([...state.equippedRelicIds, offer.relicId]),
      shop: Object.freeze({ ...shop, relicOffers: Object.freeze(nextOffers) }),
    });
  }
  if (move.type === 'SELL_RELIC') {
    const refund = findRelicById(state.equippedRelicIds[move.slotIndex])?.sellPrice ?? 1;
    return Object.freeze({
      ...state,
      coins: state.coins + refund,
      equippedRelicIds: Object.freeze(
        state.equippedRelicIds.filter((_, i) => i !== move.slotIndex),
      ),
    });
  }
  if (move.type === 'SWAP_RELIC') {
    return applySwapRelic(state, move.offerIndex, move.replaceSlotIndex);
  }
  if (move.type === 'BUY_EXTRA') {
    return applyBuyExtra(state, move.offerIndex);
  }
  if (move.type === 'REROLL_SHOP') {
    return Object.freeze({
      ...state,
      coins: state.coins - shop.rerollCost,
      shop: generateShopState(state.equippedRelicIds, random, 0),
    });
  }
  if (move.type === 'NEXT_ROUND') {
    const nextStage = state.stageIndex + 1;
    const nextBlind = buildBlindForStage(nextStage);
    let seq = state.tileSequence;
    const hand: RelicTile[] = [];
    for (let i = 0; i < HAND_SIZE; i += 1) {
      seq += 1;
      hand.push(drawTile(random, seq));
    }
    return Object.freeze({
      ...state,
      board: clearBoard(state, nextStage),
      phase: 'PLAYING',
      stageIndex: nextStage,
      blind: nextBlind,
      roundScore: 0,
      handsRemaining: nextBlind.maxHands,
      discardsRemaining: nextBlind.maxDiscards,
      hand: Object.freeze(hand),
      doubleNextHand: false,
      shop: null,
      lastHand: null,
      tileSequence: seq,
    });
  }
  return state;
}

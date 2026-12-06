import type { IRandom } from '../../random/irandom';
import {
  BOARD_SHAPE_COUNT,
  BOSS_BLUEPRINT_COUNT,
  buildBlindForStage,
} from './hexa-relic-blinds';
import {
  HAND_SIZE,
  MAX_EQUIPPED_RELICS,
  PATTERN_ORDER,
  RELIC_PATTERNS,
  SHOP_REROLL_COST,
  type BoosterPackKind,
  type HexaRelicMove,
  type HexaRelicState,
  type OpenedBoosterPack,
  type OpenedPackOption,
  type RelicShopState,
  type RelicTile,
  type ShopBoosterPackOffer,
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

  const packOffers: ShopBoosterPackOffer[] = [
    Object.freeze({
      id: 'pack-pattern',
      kind: 'PATTERN_PACK' as const,
      name: 'Sobre Celestial',
      subtitle: 'Elige 1 de 3 mejoras de patron',
      price: 5,
      opened: false,
    }),
    Object.freeze({
      id: 'pack-relic',
      kind: 'RELIC_PACK' as const,
      name: 'Sobre de Reliquias',
      subtitle: 'Elige 1 de 2 reliquias al azar',
      price: 8,
      opened: false,
    }),
  ];

  return Object.freeze({
    relicOffers: Object.freeze(relicOffers),
    packOffers: Object.freeze(packOffers),
    openedPack: null,
    rerollCost: SHOP_REROLL_COST,
    lastRewardCoins: rewardCoins,
  });
}

function buildOpenedPack(
  kind: BoosterPackKind,
  packName: string,
  equippedRelicIds: readonly string[],
  random: IRandom,
): OpenedBoosterPack {
  if (kind === 'PATTERN_PACK') {
    const pool = PATTERN_ORDER.filter((k) => k !== 'high_tile');
    const chosen = pickRandomDistinct(pool, 3, random);
    const options: OpenedPackOption[] = chosen.map((patKey, optionIndex) => {
      const def = RELIC_PATTERNS[patKey];
      return Object.freeze({
        optionIndex,
        kind: 'PATTERN_UPGRADE' as const,
        targetKey: patKey,
        name: def.name,
        description: `+${def.upgradeChips} Base y +${def.upgradeMult} Mult`,
        iconKey: patKey,
        accentColor: '#7C3AED',
      });
    });
    return Object.freeze({ packKind: kind, packName, options: Object.freeze(options) });
  }

  const owned = new Set(equippedRelicIds);
  const available = RELIC_CATALOG.filter((r) => !owned.has(r.id));
  const chosen = pickRandomDistinct(available, 2, random);
  const options: OpenedPackOption[] = chosen.map((relic, optionIndex) =>
    Object.freeze({
      optionIndex,
      kind: 'RELIC' as const,
      targetKey: relic.id,
      name: relic.name,
      description: relic.description,
      iconKey: relic.iconKey,
      accentColor: relic.accentColor,
      rarity: relic.rarity,
    }),
  );
  return Object.freeze({ packKind: kind, packName, options: Object.freeze(options) });
}

function canSwapRelic(
  state: HexaRelicState,
  offerIndex: number,
  replaceSlotIndex: number,
): boolean {
  const isFull = state.equippedRelicIds.length >= MAX_EQUIPPED_RELICS;
  const offer = state.shop?.relicOffers[offerIndex];
  const targetId = state.equippedRelicIds[replaceSlotIndex];
  const target = targetId ? findRelicById(targetId) : undefined;
  return Boolean(
    isFull && offer && !offer.sold && target && state.coins + target.sellPrice >= offer.price,
  );
}

function canBuyRelicOffer(state: HexaRelicState, offerIndex: number): boolean {
  const offer = state.shop?.relicOffers[offerIndex];
  const hasSlot = state.equippedRelicIds.length < MAX_EQUIPPED_RELICS;
  return Boolean(offer && !offer.sold && hasSlot && state.coins >= offer.price);
}

function canOpenPack(state: HexaRelicState, packIndex: number): boolean {
  const pack = state.shop?.packOffers[packIndex];
  return Boolean(pack && !pack.opened && !state.shop?.openedPack && state.coins >= pack.price);
}

function canPickPackOption(
  state: HexaRelicState,
  optionIndex: number,
  replaceSlotIndex?: number,
): boolean {
  const option = state.shop?.openedPack?.options[optionIndex];
  if (!option) return false;
  if (option.kind === 'PATTERN_UPGRADE') return true;
  if (state.equippedRelicIds.length < MAX_EQUIPPED_RELICS) return true;
  return (
    replaceSlotIndex !== undefined &&
    replaceSlotIndex >= 0 &&
    replaceSlotIndex < state.equippedRelicIds.length
  );
}

function isValidPackMove(state: HexaRelicState, move: HexaRelicMove): boolean {
  if (move.type === 'OPEN_PACK') return canOpenPack(state, move.packIndex);
  if (move.type === 'PICK_PACK_OPTION') {
    return canPickPackOption(state, move.optionIndex, move.replaceSlotIndex);
  }
  if (move.type === 'SKIP_PACK') return state.shop?.openedPack !== null;
  return false;
}

export function isValidShopMove(state: HexaRelicState, move: HexaRelicMove): boolean {
  const shop = state.shop;
  if (!shop) return false;
  switch (move.type) {
    case 'NEXT_ROUND':
      return shop.openedPack === null;
    case 'REROLL_SHOP':
      return shop.openedPack === null && state.coins >= shop.rerollCost;
    case 'SELL_RELIC':
      return move.slotIndex >= 0 && move.slotIndex < state.equippedRelicIds.length;
    case 'SWAP_RELIC':
      return canSwapRelic(state, move.offerIndex, move.replaceSlotIndex);
    case 'BUY_RELIC':
      return canBuyRelicOffer(state, move.offerIndex);
    default:
      return isValidPackMove(state, move);
  }
}

function applyPickPackOption(
  state: HexaRelicState,
  optionIndex: number,
  replaceSlotIndex?: number,
): HexaRelicState {
  const shop = state.shop!;
  const option = shop.openedPack!.options[optionIndex];
  const closedShop = Object.freeze({ ...shop, openedPack: null });

  if (option.kind === 'PATTERN_UPGRADE') {
    const patKey = option.targetKey as keyof typeof state.patternLevels;
    return Object.freeze({
      ...state,
      patternLevels: Object.freeze({
        ...state.patternLevels,
        [patKey]: (state.patternLevels[patKey] ?? 1) + 1,
      }),
      shop: closedShop,
    });
  }

  if (replaceSlotIndex !== undefined) {
    const replacedId = state.equippedRelicIds[replaceSlotIndex];
    const refund = findRelicById(replacedId)?.sellPrice ?? 1;
    const nextEquipped = state.equippedRelicIds.map((id, idx) =>
      idx === replaceSlotIndex ? option.targetKey : id,
    );
    return Object.freeze({
      ...state,
      coins: state.coins + refund,
      equippedRelicIds: Object.freeze(nextEquipped),
      shop: closedShop,
    });
  }

  return Object.freeze({
    ...state,
    equippedRelicIds: Object.freeze([...state.equippedRelicIds, option.targetKey]),
    shop: closedShop,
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

function applyOpenPack(
  state: HexaRelicState,
  packIndex: number,
  random: IRandom,
): HexaRelicState {
  const shop = state.shop!;
  const pack = shop.packOffers[packIndex];
  const nextPacks = shop.packOffers.map((p, i) =>
    i === packIndex ? Object.freeze({ ...p, opened: true }) : p,
  );
  const openedPack = buildOpenedPack(
    pack.kind,
    pack.name,
    state.equippedRelicIds,
    random,
  );
  return Object.freeze({
    ...state,
    coins: state.coins - pack.price,
    shop: Object.freeze({
      ...shop,
      packOffers: Object.freeze(nextPacks),
      openedPack,
    }),
  });
}

function pickDifferentIndex(current: number, total: number, random: IRandom): number {
  if (total <= 1) return 0;
  const candidate = random.nextInt(0, total - 1);
  return candidate === current ? (candidate + 1) % total : candidate;
}

function applyNextRound(
  state: HexaRelicState,
  random: IRandom,
  buildNextBoard: (nextStage: number, shapeIdx: number, bossIdx: number) => HexaRelicState['board'],
  drawTile: (random: IRandom, seq: number) => RelicTile,
): HexaRelicState {
  const nextStage = state.stageIndex + 1;
  const isNewLevel = nextStage % 3 === 0;
  const nextBossIndex = isNewLevel
    ? pickDifferentIndex(state.levelBossIndex, BOSS_BLUEPRINT_COUNT, random)
    : state.levelBossIndex;
  const nextShapeIndex = isNewLevel
    ? pickDifferentIndex(state.levelShapeIndex, BOARD_SHAPE_COUNT, random)
    : state.levelShapeIndex;
  const nextBlind = buildBlindForStage(nextStage, nextBossIndex);
  const targetHandSize = Math.max(4, HAND_SIZE + nextBlind.handSizeDelta);
  let seq = state.tileSequence;
  const hand: RelicTile[] = [];
  for (let i = 0; i < targetHandSize; i += 1) {
    seq += 1;
    hand.push(drawTile(random, seq));
  }
  return Object.freeze({
    ...state,
    board: buildNextBoard(nextStage, nextShapeIndex, nextBossIndex),
    phase: 'PLAYING',
    stageIndex: nextStage,
    levelBossIndex: nextBossIndex,
    levelShapeIndex: nextShapeIndex,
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

function applyPackMove(
  state: HexaRelicState,
  move: HexaRelicMove,
  random: IRandom,
): HexaRelicState {
  const shop = state.shop!;
  if (move.type === 'OPEN_PACK') return applyOpenPack(state, move.packIndex, random);
  if (move.type === 'PICK_PACK_OPTION') {
    return applyPickPackOption(state, move.optionIndex, move.replaceSlotIndex);
  }
  if (move.type === 'SKIP_PACK') {
    return Object.freeze({ ...state, shop: Object.freeze({ ...shop, openedPack: null }) });
  }
  return state;
}

export function applyShopMove(
  state: HexaRelicState,
  move: HexaRelicMove,
  random: IRandom,
  buildNextBoard: (nextStage: number, shapeIdx: number, bossIdx: number) => HexaRelicState['board'],
  drawTile: (random: IRandom, seq: number) => RelicTile,
): HexaRelicState {
  const shop = state.shop!;
  switch (move.type) {
    case 'BUY_RELIC': {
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
    case 'SELL_RELIC': {
      const refund = findRelicById(state.equippedRelicIds[move.slotIndex])?.sellPrice ?? 1;
      return Object.freeze({
        ...state,
        coins: state.coins + refund,
        equippedRelicIds: Object.freeze(
          state.equippedRelicIds.filter((_, i) => i !== move.slotIndex),
        ),
      });
    }
    case 'SWAP_RELIC':
      return applySwapRelic(state, move.offerIndex, move.replaceSlotIndex);
    case 'REROLL_SHOP':
      return Object.freeze({
        ...state,
        coins: state.coins - shop.rerollCost,
        shop: generateShopState(state.equippedRelicIds, random, 0),
      });
    case 'NEXT_ROUND':
      return applyNextRound(state, random, buildNextBoard, drawTile);
    default:
      return applyPackMove(state, move, random);
  }
}

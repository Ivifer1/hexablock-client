import type {
  GameId,
  RoguelikeCellDTO,
  RoguelikeHandTileDTO,
  RoguelikeLastHandDTO,
  RoguelikePatternInfoDTO,
  RoguelikePowerUpDTO,
  RoguelikeRelicDTO,
  RoguelikeShopRelicDTO,
  RoguelikeShopViewDTO,
  RoguelikeStageNodeDTO,
  RoguelikeViewDTO,
} from '../../application/dtos';
import { GameStatus } from '../../domain/rules/game-status';
import {
  buildBlindForStage,
  detectBestRelicPattern,
  findRelicById,
  MAX_EQUIPPED_RELICS,
  PATTERN_ORDER,
  RELIC_PATTERNS,
  RELIC_POWERUP_IDS,
  type DetectedPattern,
  type HexaRelicState,
  type ShopRelicOffer,
} from '../../domain/variants/hexa-relic';

export interface RoguelikeViewMappingInput {
  readonly state: HexaRelicState;
  readonly gameId: GameId;
  readonly titleKey: string;
  readonly accentColor: string;
  readonly bestScore: number;
  readonly selectedHandIndex: number;
  readonly activePowerUpId: string | null;
}

const POWERUP_META: readonly {
  readonly id: string;
  readonly name: string;
  readonly iconKey: string;
}[] = [
  { id: RELIC_POWERUP_IDS.WILD_PAINT, name: 'Comodín', iconKey: 'paint' },
  { id: RELIC_POWERUP_IDS.DOUBLE_HAND, name: 'Mano ×2', iconKey: 'bolt' },
  { id: RELIC_POWERUP_IDS.FROST_BREAKER, name: 'Romper', iconKey: 'hammer' },
  { id: RELIC_POWERUP_IDS.SHUFFLE_HAND, name: 'Barajar', iconKey: 'shuffle' },
];

const FALLBACK_RELIC = {
  name: 'Reliquia',
  description: '',
  iconKey: 'prism',
  accentColor: '#E11D48',
  rarity: 'common' as const,
  sellPrice: 1,
};

function mapShopRelicOffer(
  offer: ShopRelicOffer,
  offerIndex: number,
  state: HexaRelicState,
  isFull: boolean,
  maxSellValue: number,
): RoguelikeShopRelicDTO {
  const def = findRelicById(offer.relicId) ?? FALLBACK_RELIC;
  const isAvailable = !offer.sold;
  const canBuyDirect = isAvailable && !isFull && state.coins >= offer.price;
  const canSwap =
    isAvailable &&
    isFull &&
    state.coins + maxSellValue >= offer.price;

  return {
    offerIndex,
    relicId: offer.relicId,
    name: def.name,
    description: def.description,
    iconKey: def.iconKey,
    accentColor: def.accentColor,
    rarity: def.rarity,
    price: offer.price,
    sold: offer.sold,
    canBuyDirect,
    canSwap,
  };
}

function mapShopView(state: HexaRelicState): RoguelikeShopViewDTO | null {
  const shop = state.shop;
  if (!shop) return null;
  const isFull = state.equippedRelicIds.length >= MAX_EQUIPPED_RELICS;
  const maxSellValue = state.equippedRelicIds.reduce(
    (best, id) => Math.max(best, findRelicById(id)?.sellPrice ?? 0),
    0,
  );

  return {
    relicOffers: shop.relicOffers.map((offer, idx) =>
      mapShopRelicOffer(offer, idx, state, isFull, maxSellValue),
    ),
    packOffers: shop.packOffers.map((pack, packIndex) => ({
      packIndex,
      kind: pack.kind,
      name: pack.name,
      subtitle: pack.subtitle,
      price: pack.price,
      opened: pack.opened,
      canOpen: !pack.opened && !shop.openedPack && state.coins >= pack.price,
    })),
    openedPack: shop.openedPack
      ? {
          packKind: shop.openedPack.packKind,
          packName: shop.openedPack.packName,
          options: shop.openedPack.options,
        }
      : null,
    rerollCost: shop.rerollCost,
    canReroll: !shop.openedPack && state.coins >= shop.rerollCost,
    lastRewardCoins: shop.lastRewardCoins,
    isRelicSlotsFull: isFull,
  };
}

function mapSingleCell(
  coord: { readonly q: number; readonly r: number },
  val: HexaRelicState['board'] extends never ? never : ReturnType<HexaRelicState['board']['getCell']>,
  patternKeys: ReadonlySet<string>,
  placedHandIndices: Set<number>,
): RoguelikeCellDTO {
  const key = `${coord.q},${coord.r}`;
  if (!val) {
    return {
      key,
      q: coord.q,
      r: coord.r,
      frozen: false,
      color: null,
      value: null,
      modifier: null,
      isPending: false,
      isInPattern: false,
    };
  }
  if (val.handIndex !== null) {
    placedHandIndices.add(val.handIndex);
  }
  const tile = val.pendingTile;
  return {
    key,
    q: coord.q,
    r: coord.r,
    frozen: val.frozen,
    color: tile ? tile.color : null,
    value: tile ? tile.value : null,
    modifier: tile ? tile.modifier : null,
    isPending: tile !== null,
    isInPattern: patternKeys.has(key),
  };
}

function mapBoardCells(
  state: HexaRelicState,
  patternKeys: ReadonlySet<string>,
): { cells: readonly RoguelikeCellDTO[]; placedHandIndices: ReadonlySet<number> } {
  const placedHandIndices = new Set<number>();
  const cells = state.board.shape
    .allCoords()
    .map((coord) =>
      mapSingleCell(coord, state.board.getCell(coord), patternKeys, placedHandIndices),
    );
  return { cells, placedHandIndices };
}

function mapRelics(state: HexaRelicState): readonly RoguelikeRelicDTO[] {
  const labels = state.lastHand?.triggeredLabels;
  return state.equippedRelicIds.map((id, slotIndex) => {
    const def = findRelicById(id) ?? FALLBACK_RELIC;
    return {
      id,
      slotIndex,
      name: def.name,
      description: def.description,
      iconKey: def.iconKey,
      accentColor: def.accentColor,
      rarity: def.rarity,
      sellPrice: def.sellPrice,
      triggerLabel: labels ? (labels[id] ?? null) : null,
    };
  });
}

function mapPowerUps(
  state: HexaRelicState,
  activePowerUpId: string | null,
): readonly RoguelikePowerUpDTO[] {
  return POWERUP_META.map((meta) => {
    const count = state.powerUps.getCount(meta.id);
    const isDouble = meta.id === RELIC_POWERUP_IDS.DOUBLE_HAND && state.doubleNextHand;
    return {
      id: meta.id,
      name: meta.name,
      iconKey: meta.iconKey,
      count,
      isActive: activePowerUpId === meta.id || isDouble,
      isAvailable: count > 0 || isDouble,
    };
  });
}

function mapPatterns(state: HexaRelicState): readonly RoguelikePatternInfoDTO[] {
  return PATTERN_ORDER.map((key) => {
    const def = RELIC_PATTERNS[key];
    const level = state.patternLevels[key] ?? 1;
    return {
      key,
      name: def.name,
      description: def.description,
      level,
      baseChips: def.baseChips + (level - 1) * def.upgradeChips,
      baseMult: def.baseMult + (level - 1) * def.upgradeMult,
    };
  });
}

function mapPreviewStats(
  state: HexaRelicState,
  preview: DetectedPattern | null,
): {
  previewPatternName: string | null;
  previewPatternLevel: number;
  previewChips: number;
  previewMult: number;
  previewCount: number;
} {
  if (!preview) {
    return {
      previewPatternName: null,
      previewPatternLevel: 1,
      previewChips: 0,
      previewMult: 0,
      previewCount: 0,
    };
  }
  const def = RELIC_PATTERNS[preview.key];
  const level = state.patternLevels[preview.key] ?? 1;
  const isForbiddenBasic =
    state.blind.forbidBasicPatterns &&
    (preview.key === 'pair' || preview.key === 'high_tile');
  return {
    previewPatternName: def.name,
    previewPatternLevel: level,
    previewChips: isForbiddenBasic ? 0 : def.baseChips + (level - 1) * def.upgradeChips,
    previewMult: isForbiddenBasic ? 0 : def.baseMult + (level - 1) * def.upgradeMult,
    previewCount: preview.coords.length,
  };
}

function mapLastHand(state: HexaRelicState): RoguelikeLastHandDTO | null {
  const lh = state.lastHand;
  if (!lh) return null;
  return {
    moveNumber: state.moveCount,
    patternName: RELIC_PATTERNS[lh.patternKey].name,
    patternLevel: lh.patternLevel,
    baseChips: lh.baseChips,
    baseMult: lh.baseMult,
    finalChips: lh.finalChips,
    finalMult: lh.finalMult,
    totalPoints: lh.totalPoints,
    triggeredRelicIds: lh.triggeredRelicIds,
    triggeredLabels: lh.triggeredLabels,
    steps: lh.steps,
  };
}

function mapAnteStages(state: HexaRelicState): readonly RoguelikeStageNodeDTO[] {
  const baseStage = (state.blind.ante - 1) * 3;
  return [0, 1, 2].map((offset) => {
    const blind = buildBlindForStage(baseStage + offset, state.levelBossIndex);
    const round = offset + 1;
    const isCompleted =
      round < state.blind.roundInAnte ||
      (round === state.blind.roundInAnte && state.phase === 'SHOP');
    const status = isCompleted
      ? 'COMPLETED'
      : round === state.blind.roundInAnte
        ? 'CURRENT'
        : 'UPCOMING';
    return {
      roundInAnte: round,
      tag: blind.tag,
      name: blind.name,
      targetScore: blind.targetScore,
      isBoss: blind.isBoss,
      bossRule: blind.bossRule,
      hideHandColors: blind.hideHandColors,
      status,
    };
  });
}

export function mapHexaRelicToViewDTO(
  input: RoguelikeViewMappingInput,
): RoguelikeViewDTO {
  const { state, selectedHandIndex, activePowerUpId } = input;
  const preview = detectBestRelicPattern(state.board);
  const patternKeys = new Set(preview ? preview.coords.map((c) => `${c.q},${c.r}`) : []);
  const { cells, placedHandIndices } = mapBoardCells(state, patternKeys);
  const nextBlind = buildBlindForStage(state.stageIndex + 1, state.levelBossIndex);

  const hand: RoguelikeHandTileDTO[] = state.hand.map((tile, index) => ({
    id: tile.id,
    index,
    color: tile.color,
    value: tile.value,
    modifier: tile.modifier,
    isPlaced: placedHandIndices.has(index),
    isSelected: index === selectedHandIndex && !placedHandIndices.has(index),
  }));

  return {
    gameId: input.gameId,
    titleKey: input.titleKey,
    accentColor: input.accentColor,
    phase: state.phase,
    isDefeated: state.status === GameStatus.LOST,
    ante: state.blind.ante,
    roundInAnte: state.blind.roundInAnte,
    anteStages: mapAnteStages(state),
    nextStageName: nextBlind.name,
    nextStageIsBoss: nextBlind.isBoss,
    stageTag: state.blind.tag,
    stageName: state.blind.name,
    isBoss: state.blind.isBoss,
    bossRule: state.blind.bossRule,
    hideHandColors: state.blind.hideHandColors,
    disabledColor: state.blind.disabledColor,
    minTilesToPlay: state.blind.minTilesToPlay,
    roundScore: state.roundScore,
    targetScore: state.blind.targetScore,
    totalScore: state.score,
    bestScore: Math.max(input.bestScore, state.score),
    handsRemaining: state.handsRemaining,
    discardsRemaining: state.discardsRemaining,
    coins: state.coins,
    maxRelics: MAX_EQUIPPED_RELICS,
    cells,
    hand,
    relics: mapRelics(state),
    powerUps: mapPowerUps(state, activePowerUpId),
    patterns: mapPatterns(state),
    ...mapPreviewStats(state, preview),
    pendingCount: placedHandIndices.size,
    canPlayHand:
      state.phase === 'PLAYING' &&
      state.handsRemaining > 0 &&
      placedHandIndices.size >= state.blind.minTilesToPlay &&
      preview !== null,
    canDiscard:
      state.phase === 'PLAYING' &&
      state.discardsRemaining > 0 &&
      !placedHandIndices.has(selectedHandIndex),
    activePowerUpId,
    doubleNextHand: state.doubleNextHand,
    shop: mapShopView(state),
    lastHand: mapLastHand(state),
  };
}

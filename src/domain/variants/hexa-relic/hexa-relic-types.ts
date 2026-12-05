import type { IBoard } from '../../board/iboard';
import type { PowerUpInventory } from '../../powerups';
import type { BaseGameState } from '../../rules/game-state';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';

export type RelicTileColor = 'cyan' | 'amber' | 'emerald' | 'violet' | 'rose';
export type RelicTileModifier = 'gold' | 'crystal' | 'wild';
export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type RelicPatternKey =
  | 'high_tile'
  | 'pair'
  | 'triangle'
  | 'line'
  | 'prisma'
  | 'chain'
  | 'diamond'
  | 'trident'
  | 'flower';

export type HexaRelicPhase = 'PLAYING' | 'SHOP';

export interface RelicTile {
  readonly id: string;
  readonly color: RelicTileColor;
  readonly value: number;
  readonly modifier: RelicTileModifier | null;
}

export interface HexaRelicCell {
  readonly frozen: boolean;
  readonly pendingTile: RelicTile | null;
  readonly handIndex: number | null;
}

export interface RelicPatternDefinition {
  readonly key: RelicPatternKey;
  readonly name: string;
  readonly description: string;
  readonly baseChips: number;
  readonly baseMult: number;
  readonly upgradeChips: number;
  readonly upgradeMult: number;
}

export interface DetectedPattern {
  readonly key: RelicPatternKey;
  readonly coords: readonly HexCoord[];
}

export interface RelicDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly rarity: RelicRarity;
  readonly price: number;
  readonly sellPrice: number;
}

export interface RelicBlindConfig {
  readonly ante: number;
  readonly roundInAnte: number;
  readonly tag: string;
  readonly name: string;
  readonly targetScore: number;
  readonly maxHands: number;
  readonly maxDiscards: number;
  readonly isBoss: boolean;
  readonly bossRule: string | null;
  readonly frozenCoords: readonly { readonly q: number; readonly r: number }[];
  readonly disabledColor: RelicTileColor | null;
  readonly hideHandColors: boolean;
}

export interface ShopRelicOffer {
  readonly relicId: string;
  readonly price: number;
  readonly sold: boolean;
}

export interface ShopExtraOffer {
  readonly id: string;
  readonly kind: 'PATTERN_UPGRADE' | 'POWERUP';
  readonly targetKey: string;
  readonly name: string;
  readonly description: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly price: number;
  readonly sold: boolean;
}

export interface RelicShopState {
  readonly relicOffers: readonly ShopRelicOffer[];
  readonly extraOffers: readonly ShopExtraOffer[];
  readonly rerollCost: number;
  readonly lastRewardCoins: number;
}

export interface LastHandSummary {
  readonly patternKey: RelicPatternKey;
  readonly patternLevel: number;
  readonly matchedCoords: readonly HexCoord[];
  readonly baseChips: number;
  readonly baseMult: number;
  readonly finalChips: number;
  readonly finalMult: number;
  readonly totalPoints: number;
  readonly triggeredRelicIds: readonly string[];
  readonly triggeredLabels: Readonly<Record<string, string>>;
}

export interface HexaRelicState
  extends BaseGameState<HexaRelicCell, HexCoord, HexDirection> {
  readonly board: IBoard<HexaRelicCell, HexCoord, HexDirection>;
  readonly phase: HexaRelicPhase;
  readonly stageIndex: number;
  readonly blind: RelicBlindConfig;
  readonly roundScore: number;
  readonly handsRemaining: number;
  readonly discardsRemaining: number;
  readonly coins: number;
  readonly hand: readonly RelicTile[];
  readonly equippedRelicIds: readonly string[];
  readonly patternLevels: Readonly<Record<RelicPatternKey, number>>;
  readonly powerUps: PowerUpInventory;
  readonly doubleNextHand: boolean;
  readonly shop: RelicShopState | null;
  readonly lastHand: LastHandSummary | null;
  readonly tileSequence: number;
}

export type HexaRelicMove =
  | { readonly type: 'PLACE_TILE'; readonly handIndex: number; readonly coord: HexCoord }
  | { readonly type: 'RECALL_TILE'; readonly coord: HexCoord }
  | { readonly type: 'RECALL_ALL' }
  | { readonly type: 'DISCARD_TILE'; readonly handIndex: number }
  | { readonly type: 'PLAY_HAND' }
  | {
      readonly type: 'USE_POWERUP';
      readonly powerUpId: string;
      readonly coord?: HexCoord;
      readonly handIndex?: number;
    }
  | { readonly type: 'BUY_RELIC'; readonly offerIndex: number }
  | { readonly type: 'SELL_RELIC'; readonly slotIndex: number }
  | { readonly type: 'SWAP_RELIC'; readonly offerIndex: number; readonly replaceSlotIndex: number }
  | { readonly type: 'BUY_EXTRA'; readonly offerIndex: number }
  | { readonly type: 'REROLL_SHOP' }
  | { readonly type: 'NEXT_ROUND' };

export const HEXA_RELIC_EVENT_TYPES = {
  HAND_PLAYED: 'HEXA_RELIC_HAND_PLAYED',
  ROUND_CLEARED: 'HEXA_RELIC_ROUND_CLEARED',
  POWERUP_USED: 'HEXA_RELIC_POWERUP_USED',
  RELIC_EQUIPPED: 'HEXA_RELIC_RELIC_EQUIPPED',
  RELIC_SOLD: 'HEXA_RELIC_RELIC_SOLD',
  RELIC_SWAPPED: 'HEXA_RELIC_RELIC_SWAPPED',
} as const;

export const MAX_EQUIPPED_RELICS = 5;
export const HAND_SIZE = 6;
export const BOARD_RADIUS = 3;
export const SHOP_REROLL_COST = 3;

export const RELIC_TILE_COLORS: readonly RelicTileColor[] = [
  'cyan',
  'amber',
  'emerald',
  'violet',
  'rose',
];

export const RELIC_PATTERNS: Readonly<Record<RelicPatternKey, RelicPatternDefinition>> = {
  flower: {
    key: 'flower',
    name: 'Flor (Anillo)',
    description: '6 fichas rodeando una celda',
    baseChips: 100,
    baseMult: 9,
    upgradeChips: 35,
    upgradeMult: 4,
  },
  trident: {
    key: 'trident',
    name: 'Tridente (Y)',
    description: '1 centro + 3 vecinos alternos del mismo color',
    baseChips: 60,
    baseMult: 5,
    upgradeChips: 22,
    upgradeMult: 3,
  },
  diamond: {
    key: 'diamond',
    name: 'Diamante',
    description: '4 del mismo color formando un rombo',
    baseChips: 55,
    baseMult: 5,
    upgradeChips: 20,
    upgradeMult: 3,
  },
  chain: {
    key: 'chain',
    name: 'Arco 4+',
    description: '4 o más fichas del mismo color conectadas',
    baseChips: 45,
    baseMult: 4,
    upgradeChips: 18,
    upgradeMult: 2,
  },
  prisma: {
    key: 'prisma',
    name: 'Prisma',
    description: 'Triángulo cerrado con 3 colores distintos',
    baseChips: 40,
    baseMult: 4,
    upgradeChips: 16,
    upgradeMult: 2,
  },
  line: {
    key: 'line',
    name: 'Eje (Línea 3+)',
    description: '3 o más del mismo color en línea recta',
    baseChips: 35,
    baseMult: 3,
    upgradeChips: 15,
    upgradeMult: 2,
  },
  triangle: {
    key: 'triangle',
    name: 'Tríada',
    description: '3 del mismo color en triángulo cerrado',
    baseChips: 30,
    baseMult: 3,
    upgradeChips: 14,
    upgradeMult: 2,
  },
  pair: {
    key: 'pair',
    name: 'Par Conectado',
    description: 'Mayor grupo de 2+ fichas seguidas del mismo color',
    baseChips: 16,
    baseMult: 2,
    upgradeChips: 8,
    upgradeMult: 1,
  },
  high_tile: {
    key: 'high_tile',
    name: 'Ficha Alta',
    description: 'Sin figura: puntúa tu ficha de mayor valor',
    baseChips: 8,
    baseMult: 1,
    upgradeChips: 5,
    upgradeMult: 1,
  },
};

export const PATTERN_ORDER: readonly RelicPatternKey[] = [
  'flower',
  'trident',
  'diamond',
  'chain',
  'prisma',
  'line',
  'triangle',
  'pair',
  'high_tile',
];

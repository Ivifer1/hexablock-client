import type { GameId } from './game-hud.dto';

export interface RoguelikeCellDTO {
  readonly key: string;
  readonly q: number;
  readonly r: number;
  readonly frozen: boolean;
  readonly color: string | null;
  readonly value: number | null;
  readonly modifier: 'gold' | 'crystal' | 'wild' | null;
  readonly isPending: boolean;
  readonly isInPattern: boolean;
}

export interface RoguelikeHandTileDTO {
  readonly id: string;
  readonly index: number;
  readonly color: string;
  readonly value: number;
  readonly modifier: 'gold' | 'crystal' | 'wild' | null;
  readonly isPlaced: boolean;
  readonly isSelected: boolean;
}

export interface RoguelikeRelicDTO {
  readonly id: string;
  readonly slotIndex: number;
  readonly name: string;
  readonly description: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly rarity: 'common' | 'rare' | 'epic' | 'legendary';
  readonly sellPrice: number;
  readonly triggerLabel: string | null;
}

export interface RoguelikePowerUpDTO {
  readonly id: string;
  readonly name: string;
  readonly iconKey: string;
  readonly count: number;
  readonly isActive: boolean;
  readonly isAvailable: boolean;
}

export interface RoguelikePatternInfoDTO {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly level: number;
  readonly baseChips: number;
  readonly baseMult: number;
}

export interface RoguelikeShopRelicDTO {
  readonly offerIndex: number;
  readonly relicId: string;
  readonly name: string;
  readonly description: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly rarity: 'common' | 'rare' | 'epic' | 'legendary';
  readonly price: number;
  readonly sold: boolean;
  readonly canBuyDirect: boolean;
  readonly canSwap: boolean;
}

export interface RoguelikeShopExtraDTO {
  readonly offerIndex: number;
  readonly name: string;
  readonly description: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly price: number;
  readonly sold: boolean;
  readonly canBuy: boolean;
}

export interface RoguelikeShopViewDTO {
  readonly relicOffers: readonly RoguelikeShopRelicDTO[];
  readonly extraOffers: readonly RoguelikeShopExtraDTO[];
  readonly rerollCost: number;
  readonly canReroll: boolean;
  readonly lastRewardCoins: number;
  readonly isRelicSlotsFull: boolean;
}

export interface RoguelikeLastHandDTO {
  readonly moveNumber: number;
  readonly patternName: string;
  readonly patternLevel: number;
  readonly finalChips: number;
  readonly finalMult: number;
  readonly totalPoints: number;
  readonly triggeredRelicIds: readonly string[];
  readonly triggeredLabels: Readonly<Record<string, string>>;
}

export interface RoguelikeStageNodeDTO {
  readonly roundInAnte: number;
  readonly tag: string;
  readonly name: string;
  readonly targetScore: number;
  readonly isBoss: boolean;
  readonly bossRule: string | null;
  readonly hideHandColors: boolean;
  readonly status: 'COMPLETED' | 'CURRENT' | 'UPCOMING';
}

export interface RoguelikeViewDTO {
  readonly gameId: GameId;
  readonly titleKey: string;
  readonly accentColor: string;
  readonly phase: 'PLAYING' | 'SHOP';
  readonly isDefeated: boolean;
  readonly ante: number;
  readonly roundInAnte: number;
  readonly anteStages: readonly RoguelikeStageNodeDTO[];
  readonly nextStageName: string;
  readonly nextStageIsBoss: boolean;
  readonly stageTag: string;
  readonly stageName: string;
  readonly isBoss: boolean;
  readonly bossRule: string | null;
  readonly hideHandColors: boolean;
  readonly roundScore: number;
  readonly targetScore: number;
  readonly totalScore: number;
  readonly bestScore: number;
  readonly handsRemaining: number;
  readonly discardsRemaining: number;
  readonly coins: number;
  readonly maxRelics: number;
  readonly cells: readonly RoguelikeCellDTO[];
  readonly hand: readonly RoguelikeHandTileDTO[];
  readonly relics: readonly RoguelikeRelicDTO[];
  readonly powerUps: readonly RoguelikePowerUpDTO[];
  readonly patterns: readonly RoguelikePatternInfoDTO[];
  readonly previewPatternName: string | null;
  readonly previewPatternLevel: number;
  readonly previewChips: number;
  readonly previewMult: number;
  readonly previewCount: number;
  readonly pendingCount: number;
  readonly canPlayHand: boolean;
  readonly canDiscard: boolean;
  readonly activePowerUpId: string | null;
  readonly doubleNextHand: boolean;
  readonly shop: RoguelikeShopViewDTO | null;
  readonly lastHand: RoguelikeLastHandDTO | null;
}

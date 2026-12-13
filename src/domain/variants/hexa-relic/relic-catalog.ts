import type { IScoringModifier, ScoringModifierDelta } from '../../powerups';
import type { TurnScoreContext } from '../../rules/iscoring-policy';
import type { HexCoord } from '../../topology/hex-coord';
import type {
  HexaRelicState,
  RelicDefinition,
  RelicPatternKey,
  RelicTileColor,
} from './hexa-relic-types';

export interface RelicEvalContext {
  readonly patternKey: RelicPatternKey;
  readonly matchedCoords: readonly HexCoord[];
  readonly handsLeftAfter: number;
  readonly discardsRemaining: number;
  readonly coins: number;
  readonly distinctHandColors: number;
  readonly unplayedHandCount: number;
  readonly isBoss: boolean;
  readonly matchedColors: readonly RelicTileColor[];
  readonly matchedValues: readonly number[];
}

export interface RelicCatalogEntry extends RelicDefinition {
  readonly evaluateEffect: (ctx: RelicEvalContext) => ScoringModifierDelta | null;
}

function isCenter(coord: HexCoord): boolean {
  return coord.q === 0 && coord.r === 0;
}

function isPerimeter(coord: HexCoord): boolean {
  const dist = (Math.abs(coord.q) + Math.abs(coord.r) + Math.abs(-coord.q - coord.r)) / 2;
  return dist >= 2;
}

function isBasicPattern(key: RelicPatternKey): boolean {
  return key === 'high_tile' || key === 'pair';
}

export const RELIC_CATALOG: readonly RelicCatalogEntry[] = [
  {
    id: 'tri_geom',
    name: 'Geómetra',
    description: '+35 Base en Tríada, Diamante o Prisma',
    iconKey: 'triangle',
    accentColor: 'cyan',
    rarity: 'common',
    price: 7,
    sellPrice: 3,
    evaluateEffect: (ctx) =>
      ctx.patternKey === 'triangle' ||
      ctx.patternKey === 'diamond' ||
      ctx.patternKey === 'prisma'
        ? { additivePoints: 35, label: '+35 Base' }
        : null,
  },
  {
    id: 'center_crown',
    name: 'Corona Central',
    description: '×2 Mult si tu patrón toca el centro (0,0)',
    iconKey: 'crown',
    accentColor: 'amber',
    rarity: 'rare',
    price: 11,
    sellPrice: 5,
    evaluateEffect: (ctx) =>
      ctx.matchedCoords.some(isCenter)
        ? { multiplicativeMultiplier: 2, label: '×2 Mult' }
        : null,
  },
  {
    id: 'prism_core',
    name: 'Prisma Vivo',
    description: '+3 Mult por cada ficha en tu patrón',
    iconKey: 'prism',
    accentColor: 'violet',
    rarity: 'epic',
    price: 15,
    sellPrice: 7,
    evaluateEffect: (ctx) => ({
      additiveMultiplier: ctx.matchedCoords.length * 3,
      label: `+${ctx.matchedCoords.length * 3} Mult`,
    }),
  },
  {
    id: 'last_spark',
    name: 'Última Chispa',
    description: '×3 Mult en tu última mano de la ronda',
    iconKey: 'flame',
    accentColor: 'rose',
    rarity: 'legendary',
    price: 19,
    sellPrice: 9,
    evaluateEffect: (ctx) =>
      ctx.handsLeftAfter === 0
        ? { multiplicativeMultiplier: 3, label: '×3 Mult' }
        : null,
  },
  {
    id: 'gold_smith',
    name: 'Orfebre',
    description: '+1 Mult por cada 2 Hexcoin ahorrados',
    iconKey: 'coin',
    accentColor: 'amber',
    rarity: 'rare',
    price: 10,
    sellPrice: 4,
    evaluateEffect: (ctx) => {
      const bonus = Math.floor(ctx.coins / 2);
      return bonus > 0 ? { additiveMultiplier: bonus, label: `+${bonus} Mult` } : null;
    },
  },
  {
    id: 'echo_axial',
    name: 'Eco Axial',
    description: '×1.75 Mult al jugar Eje, Tridente o Flor',
    iconKey: 'echo',
    accentColor: 'emerald',
    rarity: 'epic',
    price: 15,
    sellPrice: 7,
    evaluateEffect: (ctx) =>
      ctx.patternKey === 'line' ||
      ctx.patternKey === 'trident' ||
      ctx.patternKey === 'flower'
        ? { multiplicativeMultiplier: 1.75, label: '×1.75 Mult' }
        : null,
  },
  {
    id: 'edge_blade',
    name: 'Filo del Borde',
    description: '+25 Base y +2 Mult si el patrón toca el perímetro',
    iconKey: 'blade',
    accentColor: 'cyan',
    rarity: 'common',
    price: 7,
    sellPrice: 3,
    evaluateEffect: (ctx) =>
      ctx.matchedCoords.some(isPerimeter)
        ? { additivePoints: 25, additiveMultiplier: 2, label: '+25 / +2M' }
        : null,
  },
  {
    id: 'rainbow_weaver',
    name: 'Tejedor',
    description: '+2 Mult por cada color distinto en tu mano',
    iconKey: 'spectrum',
    accentColor: 'violet',
    rarity: 'rare',
    price: 11,
    sellPrice: 5,
    evaluateEffect: (ctx) =>
      ctx.distinctHandColors >= 2
        ? {
            additiveMultiplier: ctx.distinctHandColors * 2,
            label: `+${ctx.distinctHandColors * 2} Mult`,
          }
        : null,
  },
  {
    id: 'hex_titan',
    name: 'Titán Hexa',
    description: '+60 Base y ×1.5 Mult en patrones de 4+ fichas',
    iconKey: 'titan',
    accentColor: 'rose',
    rarity: 'legendary',
    price: 22,
    sellPrice: 10,
    evaluateEffect: (ctx) =>
      ctx.matchedCoords.length >= 4
        ? { additivePoints: 60, multiplicativeMultiplier: 1.5, label: '+60 · ×1.5M' }
        : null,
  },
  {
    id: 'steady_pulse',
    name: 'Pulso Constante',
    description: '+20 Base y +2 Mult en cada mano jugada',
    iconKey: 'pulse',
    accentColor: 'emerald',
    rarity: 'common',
    price: 7,
    sellPrice: 3,
    evaluateEffect: () => ({
      additivePoints: 20,
      additiveMultiplier: 2,
      label: '+20 / +2M',
    }),
  },
  {
    id: 'discard_vault',
    name: 'Ahorrador',
    description: '+4 Mult por cada descarte sin usar',
    iconKey: 'shield',
    accentColor: 'emerald',
    rarity: 'rare',
    price: 10,
    sellPrice: 4,
    evaluateEffect: (ctx) =>
      ctx.discardsRemaining > 0
        ? {
            additiveMultiplier: ctx.discardsRemaining * 4,
            label: `+${ctx.discardsRemaining * 4} Mult`,
          }
        : null,
  },
  {
    id: 'boss_slayer',
    name: 'Cazador',
    description: '×2.5 Mult durante rondas de Jefe',
    iconKey: 'skull',
    accentColor: 'rose',
    rarity: 'epic',
    price: 14,
    sellPrice: 6,
    evaluateEffect: (ctx) =>
      ctx.isBoss ? { multiplicativeMultiplier: 2.5, label: '×2.5 Mult' } : null,
  },
  {
    id: 'full_hand_sage',
    name: 'Mano Llena',
    description: '+15 Base por cada ficha que conservas en mano',
    iconKey: 'hand',
    accentColor: 'violet',
    rarity: 'rare',
    price: 11,
    sellPrice: 5,
    evaluateEffect: (ctx) =>
      ctx.unplayedHandCount > 0
        ? {
            additivePoints: ctx.unplayedHandCount * 15,
            label: `+${ctx.unplayedHandCount * 15} Base`,
          }
        : null,
  },
  {
    id: 'monolith',
    name: 'Monolito',
    description: '×2 Mult si todas las fichas del patrón valen 20+',
    iconKey: 'pillar',
    accentColor: 'cyan',
    rarity: 'epic',
    price: 15,
    sellPrice: 7,
    evaluateEffect: (ctx) =>
      ctx.matchedValues.length > 0 && ctx.matchedValues.every((v) => v >= 20)
        ? { multiplicativeMultiplier: 2, label: '×2 Mult' }
        : null,
  },
  {
    id: 'quick_spark',
    name: 'Chispa Rápida',
    description: '+45 Base si aún te quedan 2 o más manos',
    iconKey: 'bolt',
    accentColor: 'amber',
    rarity: 'common',
    price: 8,
    sellPrice: 3,
    evaluateEffect: (ctx) =>
      ctx.handsLeftAfter >= 2 ? { additivePoints: 45, label: '+45 Base' } : null,
  },
  {
    id: 'symphony',
    name: 'Sinfonía',
    description: '+45 Base y +3 Mult en Arco, Prisma o Flor',
    iconKey: 'star',
    accentColor: 'rose',
    rarity: 'rare',
    price: 12,
    sellPrice: 5,
    evaluateEffect: (ctx) =>
      ctx.patternKey === 'chain' ||
      ctx.patternKey === 'prisma' ||
      ctx.patternKey === 'flower'
        ? { additivePoints: 45, additiveMultiplier: 3, label: '+45 / +3M' }
        : null,
  },
  {
    id: 'alchemist',
    name: 'Alquimista',
    description: '+3 Mult en Par/Ficha Alta, +6 Mult en figuras',
    iconKey: 'flask',
    accentColor: 'violet',
    rarity: 'common',
    price: 9,
    sellPrice: 4,
    evaluateEffect: (ctx) => {
      const bonus = isBasicPattern(ctx.patternKey) ? 3 : 6;
      return { additiveMultiplier: bonus, label: `+${bonus} Mult` };
    },
  },
  {
    id: 'cyan_core',
    name: 'Núcleo Frío',
    description: '+25 Base por cada ficha Cian o Esmeralda usada',
    iconKey: 'gem',
    accentColor: 'cyan',
    rarity: 'common',
    price: 8,
    sellPrice: 3,
    evaluateEffect: (ctx) => {
      const count = ctx.matchedColors.filter((c) => c === 'cyan' || c === 'emerald').length;
      return count > 0
        ? { additivePoints: count * 25, label: `+${count * 25} Base` }
        : null;
    },
  },
];

const RELIC_MAP = new Map<string, RelicCatalogEntry>(
  RELIC_CATALOG.map((entry) => [entry.id, entry]),
);

export function findRelicById(id: string): RelicCatalogEntry | undefined {
  return RELIC_MAP.get(id);
}

export function createRelicScoringModifier(
  entry: RelicCatalogEntry,
): IScoringModifier<HexaRelicState> {
  return {
    id: entry.id,
    evaluate(context: TurnScoreContext<HexaRelicState>): ScoringModifierDelta | null {
      const summary = context.afterState.lastHand;
      if (!summary) return null;
      const before = context.beforeState;
      const distinctHandColors = new Set(before.hand.map((tile) => tile.color)).size;
      const placedCount = before.board
        .getOccupiedCells()
        .filter((c) => Boolean(c.content.pendingTile)).length;
      const matchedColors: RelicTileColor[] = [];
      const matchedValues: number[] = [];
      for (const coord of summary.matchedCoords) {
        const tile = before.board.getCell(coord)?.pendingTile;
        if (tile) {
          matchedColors.push(tile.color);
          matchedValues.push(tile.value);
        }
      }
      return entry.evaluateEffect({
        patternKey: summary.patternKey,
        matchedCoords: summary.matchedCoords,
        handsLeftAfter: context.afterState.handsRemaining,
        discardsRemaining: before.discardsRemaining,
        coins: context.afterState.coins - (context.afterState.shop?.lastRewardCoins ?? 0),
        distinctHandColors,
        unplayedHandCount: Math.max(0, before.hand.length - placedCount),
        isBoss: before.blind.isBoss,
        matchedColors,
        matchedValues,
      });
    },
  };
}

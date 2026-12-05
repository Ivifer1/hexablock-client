import type { IScoringModifier, ScoringModifierDelta } from '../../powerups';
import type { TurnScoreContext } from '../../rules/iscoring-policy';
import type { HexCoord } from '../../topology/hex-coord';
import type {
  HexaRelicState,
  RelicDefinition,
  RelicPatternKey,
} from './hexa-relic-types';

export interface RelicEvalContext {
  readonly patternKey: RelicPatternKey;
  readonly matchedCoords: readonly HexCoord[];
  readonly handsLeftAfter: number;
  readonly coins: number;
  readonly distinctHandColors: number;
}

export interface RelicCatalogEntry extends RelicDefinition {
  readonly evaluateEffect: (ctx: RelicEvalContext) => ScoringModifierDelta | null;
}

function isCenter(coord: HexCoord): boolean {
  return coord.q === 0 && coord.r === 0;
}

function isPerimeter(coord: HexCoord): boolean {
  const dist = (Math.abs(coord.q) + Math.abs(coord.r) + Math.abs(-coord.q - coord.r)) / 2;
  return dist === 3;
}

export const RELIC_CATALOG: readonly RelicCatalogEntry[] = [
  {
    id: 'tri_geom',
    name: 'Geómetra',
    description: '+35 Base en Tríada, Diamante o Prisma',
    iconKey: 'triangle',
    accentColor: '#0891B2',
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
    accentColor: '#D97706',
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
    accentColor: '#7C3AED',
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
    accentColor: '#E11D48',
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
    description: '+1 Mult por cada 2 monedas ahorradas',
    iconKey: 'coin',
    accentColor: '#D97706',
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
    accentColor: '#059669',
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
    accentColor: '#0891B2',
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
    accentColor: '#7C3AED',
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
    accentColor: '#E11D48',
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
    accentColor: '#059669',
    rarity: 'common',
    price: 7,
    sellPrice: 3,
    evaluateEffect: () => ({
      additivePoints: 20,
      additiveMultiplier: 2,
      label: '+20 / +2M',
    }),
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
      const distinctHandColors = new Set(
        context.beforeState.hand.map((tile) => tile.color),
      ).size;
      return entry.evaluateEffect({
        patternKey: summary.patternKey,
        matchedCoords: summary.matchedCoords,
        handsLeftAfter: context.afterState.handsRemaining,
        coins: context.afterState.coins,
        distinctHandColors,
      });
    },
  };
}

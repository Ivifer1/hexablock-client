import { BoardShape } from '../../topology/board-shape';
import { HexCoord } from '../../topology/hex-coord';
import type { RelicBlindConfig, RelicTileColor } from './hexa-relic-types';

interface BossBlueprint {
  readonly name: string;
  readonly bossRule: string;
  readonly frozenCoords: readonly { readonly q: number; readonly r: number }[];
  readonly maxHands: number;
  readonly maxDiscards: number;
  readonly hideHandColors: boolean;
  readonly disabledColor: RelicTileColor | null;
  readonly minTilesToPlay: number;
  readonly forbidBasicPatterns: boolean;
  readonly handSizeDelta: number;
  readonly targetMultiplier: number;
}

const BOSS_BLUEPRINTS: readonly BossBlueprint[] = [
  {
    name: 'Muro Glacial',
    bossRule: '4 celdas centrales bloqueadas',
    frozenCoords: [
      { q: 0, r: 0 },
      { q: 1, r: -1 },
      { q: -1, r: 1 },
      { q: 0, r: 1 },
    ],
    maxHands: 3,
    maxDiscards: 1,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
  {
    name: 'Un Solo Golpe',
    bossRule: 'Solo 1 mano para ganar (objetivo reducido)',
    frozenCoords: [],
    maxHands: 1,
    maxDiscards: 3,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 0.45,
  },
  {
    name: 'Velo Ciego',
    bossRule: 'Fichas ocultas en mano y tablero hasta puntuar',
    frozenCoords: [{ q: 0, r: 0 }],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: true,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 0.85,
  },
  {
    name: 'Sin Regreso',
    bossRule: '0 descartes y 3 celdas bloqueadas',
    frozenCoords: [
      { q: 1, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: -1 },
    ],
    maxHands: 3,
    maxDiscards: 0,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
  {
    name: 'Anillo Roto',
    bossRule: '6 celdas del borde bloqueadas',
    frozenCoords: [
      { q: 2, r: 0 },
      { q: -2, r: 0 },
      { q: 0, r: 2 },
      { q: 0, r: -2 },
      { q: 2, r: -2 },
      { q: -2, r: 2 },
    ],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
  {
    name: 'El Purista',
    bossRule: 'Par y Ficha Alta no puntuan (solo figuras)',
    frozenCoords: [],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: true,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
  {
    name: 'Mano Corta',
    bossRule: 'Mano reducida a 6 fichas y 2 bloqueos',
    frozenCoords: [
      { q: 1, r: -1 },
      { q: -1, r: 1 },
    ],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: -2,
    targetMultiplier: 0.95,
  },
  {
    name: 'Veto Cromatico',
    bossRule: 'Las fichas Cian no suman valor base',
    frozenCoords: [{ q: 0, r: 0 }],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: false,
    disabledColor: 'cyan',
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
  {
    name: 'Mano Pesada',
    bossRule: 'Debes colocar al menos 4 fichas por mano',
    frozenCoords: [],
    maxHands: 3,
    maxDiscards: 2,
    hideHandColors: false,
    disabledColor: null,
    minTilesToPlay: 4,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
    targetMultiplier: 1,
  },
];

const ANTE_BASE_TARGETS = [550, 1400, 3400, 8200, 18500, 40000, 85000, 175000];
const ROUND_MULTIPLIERS = [1, 1.5, 2.2];

export const BOARD_SHAPE_COUNT = 4;
export const BOSS_BLUEPRINT_COUNT = BOSS_BLUEPRINTS.length;

/**
 * Generates a distinct compact hex board silhouette by variant index (19-23 cells)
 * so every level can randomly roll a fresh board shape that fits mobile screens.
 */
export function buildBoardShapeForLevel(variantIndex: number): BoardShape {
  const variant =
    ((Math.abs(variantIndex) % BOARD_SHAPE_COUNT) + BOARD_SHAPE_COUNT) % BOARD_SHAPE_COUNT;
  if (variant === 0) {
    return BoardShape.hexagonal(2);
  }
  const base = BoardShape.hexagonal(2).allCoords();
  if (variant === 1) {
    return BoardShape.fromCoords([
      ...base,
      new HexCoord(3, -1),
      new HexCoord(-3, 1),
    ]);
  }
  if (variant === 2) {
    return BoardShape.fromCoords([
      ...base,
      new HexCoord(0, -3),
      new HexCoord(0, 3),
      new HexCoord(3, -2),
      new HexCoord(-3, 2),
    ]);
  }
  const trimmed = base.filter(
    (c) => !(c.q === 2 && c.r === 0) && !(c.q === -2 && c.r === 0),
  );
  return BoardShape.fromCoords([
    ...trimmed,
    new HexCoord(1, -3),
    new HexCoord(-1, 3),
    new HexCoord(2, -3),
    new HexCoord(-2, 3),
  ]);
}

function computeLevelBaseTarget(level: number): number {
  const idx = level - 1;
  if (idx < ANTE_BASE_TARGETS.length) {
    return ANTE_BASE_TARGETS[idx];
  }
  const last = ANTE_BASE_TARGETS[ANTE_BASE_TARGETS.length - 1];
  return last * Math.pow(2.3, idx - (ANTE_BASE_TARGETS.length - 1));
}

export function buildBlindForStage(
  stageIndex: number,
  bossIndex?: number,
): RelicBlindConfig {
  const safeIdx = Math.max(0, stageIndex);
  const level = Math.floor(safeIdx / 3) + 1;
  const roundInLevel = (safeIdx % 3) + 1;
  const rawTarget =
    computeLevelBaseTarget(level) * (ROUND_MULTIPLIERS[roundInLevel - 1] ?? 2.2);

  if (roundInLevel === 3) {
    const resolvedBossIdx =
      bossIndex !== undefined
        ? Math.abs(bossIndex) % BOSS_BLUEPRINTS.length
        : (level - 1) % BOSS_BLUEPRINTS.length;
    const boss = BOSS_BLUEPRINTS[resolvedBossIdx];
    const targetScore = Math.round((rawTarget * boss.targetMultiplier) / 10) * 10;
    return Object.freeze({
      ante: level,
      roundInAnte: roundInLevel,
      tag: `JEFE · N${level}`,
      name: boss.name,
      targetScore,
      maxHands: boss.maxHands,
      maxDiscards: boss.maxDiscards,
      isBoss: true,
      bossRule: boss.bossRule,
      frozenCoords: boss.frozenCoords,
      disabledColor: boss.disabledColor,
      hideHandColors: boss.hideHandColors,
      minTilesToPlay: boss.minTilesToPlay,
      forbidBasicPatterns: boss.forbidBasicPatterns,
      handSizeDelta: boss.handSizeDelta,
    });
  }

  const targetScore = Math.round(rawTarget / 10) * 10;
  const isElite = roundInLevel === 2;
  return Object.freeze({
    ante: level,
    roundInAnte: roundInLevel,
    tag: `NIVEL ${level} · R${roundInLevel}`,
    name: isElite ? 'Ronda Elite' : 'Ronda Inicial',
    targetScore,
    maxHands: 3,
    maxDiscards: 2,
    isBoss: false,
    bossRule: null,
    frozenCoords: [],
    disabledColor: null,
    hideHandColors: false,
    minTilesToPlay: 1,
    forbidBasicPatterns: false,
    handSizeDelta: 0,
  });
}

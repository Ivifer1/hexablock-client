import type { RelicBlindConfig } from './hexa-relic-types';

interface BossBlueprint {
  readonly name: string;
  readonly bossRule: string;
  readonly frozenCoords: readonly { readonly q: number; readonly r: number }[];
  readonly maxHands: number;
  readonly maxDiscards: number;
  readonly hideHandColors: boolean;
}

const BOSS_BLUEPRINTS: readonly BossBlueprint[] = [
  {
    name: 'Muro Glacial',
    bossRule: '10 celdas bloqueadas en el tablero',
    frozenCoords: [
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 1 },
      { q: 0, r: -1 },
      { q: 1, r: -1 },
      { q: -1, r: 1 },
      { q: 2, r: 0 },
      { q: -2, r: 0 },
      { q: 0, r: 2 },
    ],
    maxHands: 4,
    maxDiscards: 2,
    hideHandColors: false,
  },
  {
    name: 'Un Solo Golpe',
    bossRule: 'Solo tienes 1 mano para ganar',
    frozenCoords: [],
    maxHands: 1,
    maxDiscards: 4,
    hideHandColors: false,
  },
  {
    name: 'Velo Ciego',
    bossRule: 'No puedes ver los colores en tu mano',
    frozenCoords: [
      { q: 0, r: 0 },
      { q: 1, r: -1 },
      { q: -1, r: 1 },
    ],
    maxHands: 4,
    maxDiscards: 3,
    hideHandColors: true,
  },
  {
    name: 'Sin Regreso',
    bossRule: '0 descartes y anillo central bloqueado',
    frozenCoords: [
      { q: 1, r: 0 },
      { q: -1, r: 0 },
      { q: 0, r: 1 },
      { q: 0, r: -1 },
      { q: 1, r: -1 },
      { q: -1, r: 1 },
    ],
    maxHands: 4,
    maxDiscards: 0,
    hideHandColors: false,
  },
];

const BASE_TARGETS = [450, 750, 1150];

export function buildBlindForStage(stageIndex: number): RelicBlindConfig {
  const safeIdx = Math.max(0, stageIndex);
  const level = Math.floor(safeIdx / 3) + 1;
  const roundInLevel = (safeIdx % 3) + 1;
  const scale = Math.pow(2.15, level - 1);
  const targetScore =
    Math.round(((BASE_TARGETS[roundInLevel - 1] ?? 1150) * scale) / 10) * 10;

  if (roundInLevel === 3) {
    const boss = BOSS_BLUEPRINTS[(level - 1) % BOSS_BLUEPRINTS.length];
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
      disabledColor: null,
      hideHandColors: boss.hideHandColors,
    });
  }

  const isElite = roundInLevel === 2;
  return Object.freeze({
    ante: level,
    roundInAnte: roundInLevel,
    tag: `NIVEL ${level} · R${roundInLevel}`,
    name: isElite ? 'Ronda Elite' : 'Ronda Inicial',
    targetScore,
    maxHands: 4,
    maxDiscards: 3,
    isBoss: false,
    bossRule: null,
    frozenCoords: [],
    disabledColor: null,
    hideHandColors: false,
  });
}

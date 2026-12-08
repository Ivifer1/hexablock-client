import { HexCoord } from '../../topology/hex-coord';
import { HexTopology } from '../../topology/hex-topology';
import {
  normalizeFitRotation,
  type FitAxialCoord,
  type FitLevelPieceSpec,
  type FitPieceColor,
  type FitSolutionStep,
  type FitStarThreshold,
  type HexaFitLevelConfig,
} from './hexa-fit-types';

interface PartitionPiece {
  readonly id: string;
  readonly color: FitPieceColor;
  readonly cells: readonly (readonly [number, number])[];
  readonly trayRotationOffset: number;
}

interface PartitionLevelSpec {
  readonly levelNumber: number;
  readonly name: { readonly es: string; readonly en: string };
  readonly pieces: readonly PartitionPiece[];
  readonly stars: readonly FitStarThreshold[];
}

const TOPOLOGY = new HexTopology();

function buildLevelFromPartition(spec: PartitionLevelSpec): HexaFitLevelConfig {
  const boardCells: FitAxialCoord[] = [];
  const pieces: FitLevelPieceSpec[] = [];
  const solution: FitSolutionStep[] = [];

  for (const part of spec.pieces) {
    const [anchorQ, anchorR] = part.cells[0];
    const rotationSteps = normalizeFitRotation(part.trayRotationOffset);
    const inverseSteps = normalizeFitRotation(-rotationSteps);

    const trayCells: FitAxialCoord[] = part.cells.map(([q, r]) => {
      boardCells.push(Object.freeze({ q, r }));
      const rel = new HexCoord(q - anchorQ, r - anchorR);
      const rotated = TOPOLOGY.rotate(rel, inverseSteps);
      return Object.freeze({ q: rotated.q, r: rotated.r });
    });

    pieces.push(
      Object.freeze({
        id: part.id,
        color: part.color,
        cells: Object.freeze(trayCells),
      }),
    );

    solution.push(
      Object.freeze({
        pieceId: part.id,
        anchor: Object.freeze({ q: anchorQ, r: anchorR }),
        rotationSteps,
      }),
    );
  }

  return Object.freeze({
    levelNumber: spec.levelNumber,
    id: `fit-${String(spec.levelNumber).padStart(3, '0')}`,
    name: Object.freeze(spec.name),
    boardCells: Object.freeze(boardCells),
    pieces: Object.freeze(pieces),
    stars: Object.freeze(spec.stars),
    solution: Object.freeze(solution),
  });
}

const LEVEL_PARTITIONS: readonly PartitionLevelSpec[] = [
  {
    levelNumber: 1,
    name: { es: 'El panal', en: 'The Honeycomb' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [0, 1]], trayRotationOffset: 1 },
      { id: 'p2', color: 'emerald', cells: [[0, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p3', color: 'amber', cells: [[-1, 0], [-1, 1]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 8, maxSeconds: 35 },
      { stars: 2, maxMoves: 13, maxSeconds: 75 },
    ],
  },
  {
    levelNumber: 2,
    name: { es: 'Arco gemelo', en: 'Twin Arch' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [2, 0], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'rose', cells: [[-1, 0], [-1, 1], [0, 1]], trayRotationOffset: 3 },
      { id: 'p3', color: 'amber', cells: [[0, -1], [1, -1], [1, -2]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 10, maxSeconds: 45 },
      { stars: 2, maxMoves: 16, maxSeconds: 90 },
    ],
  },
  {
    levelNumber: 3,
    name: { es: 'La corona', en: 'The Crown' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [0, 1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[1, -1], [2, -1], [2, -2]], trayRotationOffset: 4 },
      { id: 'p3', color: 'violet', cells: [[-1, 0], [-2, 1], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p4', color: 'amber', cells: [[0, -1], [-1, -1], [-1, -2]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 13, maxSeconds: 55 },
      { stars: 2, maxMoves: 20, maxSeconds: 110 },
    ],
  },
  {
    levelNumber: 4,
    name: { es: 'Reloj de arena', en: 'Hourglass' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [1, -1], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'rose', cells: [[-1, 0], [-2, 1], [-1, 1], [0, 1]], trayRotationOffset: 4 },
      { id: 'p3', color: 'emerald', cells: [[0, -1], [0, -2], [1, -2]], trayRotationOffset: 3 },
      { id: 'p4', color: 'amber', cells: [[0, 2], [-1, 2], [1, 1]], trayRotationOffset: 1 },
    ],
    stars: [
      { stars: 3, maxMoves: 14, maxSeconds: 65 },
      { stars: 2, maxMoves: 22, maxSeconds: 120 },
    ],
  },
  {
    levelNumber: 5,
    name: { es: 'La brújula', en: 'The Compass' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [0, 1], [-1, 1]], trayRotationOffset: 3 },
      { id: 'p2', color: 'emerald', cells: [[2, 0], [2, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p3', color: 'amber', cells: [[0, -1], [0, -2], [1, -2]], trayRotationOffset: 5 },
      { id: 'p4', color: 'rose', cells: [[-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 1 },
      { id: 'p5', color: 'violet', cells: [[-1, 2], [0, 2], [1, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 17, maxSeconds: 75 },
      { stars: 2, maxMoves: 26, maxSeconds: 140 },
    ],
  },
  {
    levelNumber: 6,
    name: { es: 'El escudo', en: 'The Shield' },
    pieces: [
      { id: 'p1', color: 'blue', cells: [[0, 0], [1, 0], [1, -1], [0, -1]], trayRotationOffset: 1 },
      { id: 'p2', color: 'cyan', cells: [[2, -1], [2, 0], [1, 1], [0, 1]], trayRotationOffset: 3 },
      { id: 'p3', color: 'rose', cells: [[-1, 0], [-1, 1], [-2, 1], [-2, 2]], trayRotationOffset: 2 },
      { id: 'p4', color: 'emerald', cells: [[-1, -1], [0, -2], [1, -2]], trayRotationOffset: 4 },
      { id: 'p5', color: 'amber', cells: [[-1, 2], [0, 2], [1, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 18, maxSeconds: 85 },
      { stars: 2, maxMoves: 28, maxSeconds: 150 },
    ],
  },
  {
    levelNumber: 7,
    name: { es: 'Hexágono completo', en: 'Full Hexagon' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [2, 0], [1, -1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[2, -1], [2, -2], [1, -2], [0, -2]], trayRotationOffset: 4 },
      { id: 'p3', color: 'violet', cells: [[0, -1], [-1, -1], [-1, 0], [-2, 0]], trayRotationOffset: 3 },
      { id: 'p4', color: 'rose', cells: [[-2, 1], [-2, 2], [-1, 2], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', color: 'amber', cells: [[0, 1], [1, 1], [0, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 19, maxSeconds: 95 },
      { stars: 2, maxMoves: 30, maxSeconds: 165 },
    ],
  },
  {
    levelNumber: 8,
    name: { es: 'El anillo', en: 'The Ring' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[1, 0], [2, 0], [2, -1], [1, -1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[2, -2], [1, -2], [0, -2], [0, -1]], trayRotationOffset: 3 },
      { id: 'p3', color: 'rose', cells: [[-1, -1], [-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 4 },
      { id: 'p4', color: 'violet', cells: [[-2, 2], [-1, 2], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', color: 'amber', cells: [[0, 1], [1, 1], [0, 2]], trayRotationOffset: 5 },
    ],
    stars: [
      { stars: 3, maxMoves: 20, maxSeconds: 100 },
      { stars: 2, maxMoves: 32, maxSeconds: 180 },
    ],
  },
  {
    levelNumber: 9,
    name: { es: 'La mariposa', en: 'The Butterfly' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [2, 0], [2, -1]], trayRotationOffset: 3 },
      { id: 'p2', color: 'amber', cells: [[1, -1], [1, -2], [2, -2]], trayRotationOffset: 2 },
      { id: 'p3', color: 'emerald', cells: [[1, 1], [2, 1], [3, 0]], trayRotationOffset: 4 },
      { id: 'p4', color: 'blue', cells: [[-1, 0], [-2, 0], [-2, 1], [-1, 1]], trayRotationOffset: 1 },
      { id: 'p5', color: 'rose', cells: [[-1, -1], [-2, -1], [-3, 0]], trayRotationOffset: 5 },
      { id: 'p6', color: 'violet', cells: [[-1, 2], [-2, 2], [-3, 2]], trayRotationOffset: 2 },
    ],
    stars: [
      { stars: 3, maxMoves: 22, maxSeconds: 110 },
      { stars: 2, maxMoves: 35, maxSeconds: 190 },
    ],
  },
  {
    levelNumber: 10,
    name: { es: 'El puente', en: 'The Bridge' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[-2, 0], [-1, 0], [0, 0], [1, 0]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[2, 0], [3, 0], [3, -1], [2, -1]], trayRotationOffset: 4 },
      { id: 'p3', color: 'amber', cells: [[-3, 1], [-2, 1], [-2, 2], [-3, 2]], trayRotationOffset: 1 },
      { id: 'p4', color: 'rose', cells: [[0, -1], [1, -1], [1, -2]], trayRotationOffset: 3 },
      { id: 'p5', color: 'violet', cells: [[2, 1], [1, 1], [1, 2], [2, 2]], trayRotationOffset: 5 },
      { id: 'p6', color: 'blue', cells: [[-2, -1], [-1, -1], [-1, -2]], trayRotationOffset: 2 },
    ],
    stars: [
      { stars: 3, maxMoves: 24, maxSeconds: 120 },
      { stars: 2, maxMoves: 38, maxSeconds: 210 },
    ],
  },
  {
    levelNumber: 11,
    name: { es: 'La fortaleza', en: 'The Fortress' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[1, 0], [2, 0], [2, -1], [3, -1]], trayRotationOffset: 3 },
      { id: 'p2', color: 'emerald', cells: [[2, -2], [1, -2], [0, -2], [0, -1]], trayRotationOffset: 2 },
      { id: 'p3', color: 'rose', cells: [[-1, -1], [-1, 0], [-2, 0], [-2, 1]], trayRotationOffset: 4 },
      { id: 'p4', color: 'amber', cells: [[-2, 2], [-1, 2], [-1, 1], [0, 1]], trayRotationOffset: 5 },
      { id: 'p5', color: 'violet', cells: [[0, 2], [1, 2], [1, 1], [2, 1]], trayRotationOffset: 1 },
      { id: 'p6', color: 'blue', cells: [[-1, -2], [-2, -1], [-3, 0], [-3, 1]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 25, maxSeconds: 130 },
      { stars: 2, maxMoves: 40, maxSeconds: 220 },
    ],
  },
  {
    levelNumber: 12,
    name: { es: 'Anillos gemelos', en: 'Twin Rings' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[1, 0], [1, -1], [0, -1], [-1, 0]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[-1, 1], [0, 1], [0, 2], [-1, 2]], trayRotationOffset: 4 },
      { id: 'p3', color: 'amber', cells: [[1, 1], [2, 1], [2, 0], [3, 0]], trayRotationOffset: 3 },
      { id: 'p4', color: 'rose', cells: [[3, -1], [3, -2], [2, -2], [1, -2]], trayRotationOffset: 5 },
      { id: 'p5', color: 'violet', cells: [[0, -2], [-1, -1], [-2, 0], [-2, 1]], trayRotationOffset: 1 },
      { id: 'p6', color: 'blue', cells: [[4, -2], [4, -1], [4, -3]], trayRotationOffset: 2 },
      { id: 'p7', color: 'cyan', cells: [[-2, 2], [-3, 2], [-3, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 28, maxSeconds: 145 },
      { stars: 2, maxMoves: 44, maxSeconds: 240 },
    ],
  },
  {
    levelNumber: 13,
    name: { es: 'La ciudadela', en: 'The Citadel' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[1, 0], [2, 0], [2, -1], [1, -1], [2, -2]], trayRotationOffset: 3 },
      { id: 'p2', color: 'emerald', cells: [[1, -2], [0, -2], [0, -1], [-1, -1]], trayRotationOffset: 2 },
      { id: 'p3', color: 'rose', cells: [[-1, 0], [-2, 0], [-2, 1], [-1, 1]], trayRotationOffset: 4 },
      { id: 'p4', color: 'amber', cells: [[0, 1], [1, 1], [0, 2], [1, 2]], trayRotationOffset: 1 },
      { id: 'p5', color: 'violet', cells: [[-1, 2], [-2, 2], [-3, 2], [-3, 1]], trayRotationOffset: 5 },
      { id: 'p6', color: 'blue', cells: [[3, -1], [3, -2], [3, -3], [2, -3]], trayRotationOffset: 2 },
      { id: 'p7', color: 'emerald', cells: [[2, 1], [3, 0], [3, 1]], trayRotationOffset: 4 },
    ],
    stars: [
      { stars: 3, maxMoves: 30, maxSeconds: 160 },
      { stars: 2, maxMoves: 46, maxSeconds: 260 },
    ],
  },
  {
    levelNumber: 14,
    name: { es: 'El laberinto', en: 'The Labyrinth' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[0, 0], [1, 0], [1, -1], [2, -1]], trayRotationOffset: 2 },
      { id: 'p2', color: 'emerald', cells: [[2, -2], [1, -2], [0, -2], [0, -3]], trayRotationOffset: 4 },
      { id: 'p3', color: 'rose', cells: [[-1, -2], [-2, -1], [-2, 0], [-1, 0]], trayRotationOffset: 3 },
      { id: 'p4', color: 'amber', cells: [[-2, 1], [-1, 1], [-1, 2], [0, 2]], trayRotationOffset: 5 },
      { id: 'p5', color: 'violet', cells: [[1, 2], [2, 1], [2, 0], [3, 0]], trayRotationOffset: 1 },
      { id: 'p6', color: 'blue', cells: [[3, -1], [3, -2], [4, -2], [4, -3]], trayRotationOffset: 2 },
      { id: 'p7', color: 'cyan', cells: [[-3, 1], [-3, 2], [-2, 2]], trayRotationOffset: 4 },
      { id: 'p8', color: 'amber', cells: [[0, 3], [1, 3], [2, 2]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 32, maxSeconds: 175 },
      { stars: 2, maxMoves: 50, maxSeconds: 280 },
    ],
  },
  {
    levelNumber: 15,
    name: { es: 'Gran corona', en: 'Grand Crown' },
    pieces: [
      { id: 'p1', color: 'cyan', cells: [[1, 0], [2, 0], [3, 0], [3, -1], [3, -2]], trayRotationOffset: 3 },
      { id: 'p2', color: 'emerald', cells: [[2, -2], [1, -2], [1, -1], [2, -3], [1, -3]], trayRotationOffset: 2 },
      { id: 'p3', color: 'rose', cells: [[0, -1], [-1, -1], [-1, -2], [0, -3]], trayRotationOffset: 4 },
      { id: 'p4', color: 'amber', cells: [[-1, 0], [-2, 0], [-3, 0], [-3, 1]], trayRotationOffset: 1 },
      { id: 'p5', color: 'violet', cells: [[-2, -1], [-2, -2], [-1, -3], [-3, -1]], trayRotationOffset: 5 },
      { id: 'p6', color: 'blue', cells: [[-1, 1], [-1, 2], [-2, 2], [-3, 2]], trayRotationOffset: 2 },
      { id: 'p7', color: 'cyan', cells: [[0, 1], [1, 1], [1, 2], [0, 2]], trayRotationOffset: 4 },
      { id: 'p8', color: 'rose', cells: [[2, 1], [2, 2], [1, 3]], trayRotationOffset: 3 },
    ],
    stars: [
      { stars: 3, maxMoves: 34, maxSeconds: 195 },
      { stars: 2, maxMoves: 54, maxSeconds: 310 },
    ],
  },
];

export const HEXA_FIT_LEVELS: readonly HexaFitLevelConfig[] = Object.freeze(
  LEVEL_PARTITIONS.map(buildLevelFromPartition),
);

export function findHexaFitLevel(levelNumber: number): HexaFitLevelConfig {
  const found = HEXA_FIT_LEVELS.find((level) => level.levelNumber === levelNumber);
  return found ?? HEXA_FIT_LEVELS[0];
}

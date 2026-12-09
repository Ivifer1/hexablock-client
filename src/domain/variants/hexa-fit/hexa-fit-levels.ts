import { HexCoord } from '../../topology/hex-coord';
import { HexTopology } from '../../topology/hex-topology';
import rawFitLevels from './hexa-fit-levels.json';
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

const LEVEL_PARTITIONS = rawFitLevels as unknown as readonly PartitionLevelSpec[];

/**
 * 15 hand-crafted Hexa Fit levels loaded from hexa-fit-levels.json configuration.
 */
export const HEXA_FIT_LEVELS: readonly HexaFitLevelConfig[] = Object.freeze(
  LEVEL_PARTITIONS.map(buildLevelFromPartition),
);

export function findHexaFitLevel(levelNumber: number): HexaFitLevelConfig {
  const found = HEXA_FIT_LEVELS.find((level) => level.levelNumber === levelNumber);
  return found ?? HEXA_FIT_LEVELS[0];
}

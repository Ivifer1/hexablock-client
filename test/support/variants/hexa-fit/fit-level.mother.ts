import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import {
  HEXA_FIT_LEVELS,
  findHexaFitLevel,
  type FitMove,
  type FitStarThreshold,
  type HexaFitLevelConfig,
} from '../../../../src/domain/variants/hexa-fit';

/** Fresh puzzle examples and moves, with no expected-result calculations. */
export class FitLevelMother {
  public static simpleSevenCellHoneycomb(): HexaFitLevelConfig {
    return Object.freeze({
      levelNumber: 1,
      id: 'fit-test-001',
      name: { es: 'Panal de prueba', en: 'Test Honeycomb' },
      boardCells: Object.freeze([
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 0, r: 1 },
        { q: -1, r: 1 },
        { q: -1, r: 0 },
        { q: 0, r: -1 },
        { q: 1, r: -1 },
      ]),
      pieces: Object.freeze([
        {
          id: 'p1',
          color: 'cyan' as const,
          cells: Object.freeze([
            { q: 0, r: 0 },
            { q: 1, r: 0 },
            { q: 0, r: 1 },
          ]),
        },
        {
          id: 'p2',
          color: 'emerald' as const,
          cells: Object.freeze([
            { q: 0, r: 0 },
            { q: 1, r: 0 },
          ]),
        },
        {
          id: 'p3',
          color: 'amber' as const,
          cells: Object.freeze([
            { q: 0, r: 0 },
            { q: 0, r: 1 },
          ]),
        },
      ]),
      stars: Object.freeze<readonly FitStarThreshold[]>([
        { stars: 3, maxMoves: 4, maxSeconds: 30 },
        { stars: 2, maxMoves: 7, maxSeconds: 90 },
      ]),
    });
  }

  public static officialLevel(levelNumber: number): HexaFitLevelConfig {
    return this.copyLevel(findHexaFitLevel(levelNumber));
  }

  public static allOfficialLevels(): readonly HexaFitLevelConfig[] {
    return HEXA_FIT_LEVELS.map((level) => this.copyLevel(level));
  }
  public static placement(
    pieceId: string,
    q: number,
    r: number,
    rotationSteps?: number,
  ): FitMove<HexCoord> {
    return Object.freeze({
      kind: 'place',
      pieceId,
      anchor: new HexCoord(q, r),
      ...(rotationSteps === undefined ? {} : { rotationSteps }),
    });
  }
  public static rotation(pieceId = 'p2', steps = 1): FitMove<HexCoord> {
    return Object.freeze({ kind: 'rotate-tray', pieceId, steps });
  }
  public static removal(pieceId = 'p1'): FitMove<HexCoord> {
    return Object.freeze({ kind: 'remove', pieceId });
  }
  public static sevenCellSolution(): readonly FitMove<HexCoord>[] {
    return [
      this.placement('p1', 0, 0, 0),
      this.placement('p2', 0, -1, 0),
      this.placement('p3', -1, 0, 0),
    ];
  }
  public static historyMoves(): readonly FitMove<HexCoord>[] {
    return [
      this.rotation(),
      this.placement('p1', 0, 0, 0),
      this.placement('p3', -1, 0, 0),
      this.removal(),
    ];
  }
  public static officialSolution(
    level: HexaFitLevelConfig,
  ): readonly FitMove<HexCoord>[] {
    return (level.solution ?? []).map((step) =>
      this.placement(
        step.pieceId,
        step.anchor.q,
        step.anchor.r,
        step.rotationSteps,
      ),
    );
  }
  private static copyLevel(level: HexaFitLevelConfig): HexaFitLevelConfig {
    return {
      ...level,
      name: { ...level.name },
      boardCells: level.boardCells.map((cell) => ({ ...cell })),
      pieces: level.pieces.map((piece) => ({
        ...piece,
        cells: piece.cells.map((cell) => ({ ...cell })),
      })),
      stars: level.stars.map((threshold) => ({ ...threshold })),
      solution: level.solution?.map((step) => ({
        ...step,
        anchor: { ...step.anchor },
      })),
    };
  }
}

import { GameEngine, type MoveOutcome } from '../../../src/domain/engine';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../src/domain/topology/hex-direction';
import { HexTopology } from '../../../src/domain/topology/hex-topology';
import {
  HEXA_FIT_LEVELS,
  HexaFitVariantFactory,
  findHexaFitLevel,
  type FitCell,
  type FitMove,
  type FitPiece,
  type FitStarThreshold,
  type FitState,
  type HexaFitLevelConfig,
} from '../../../src/domain/variants/hexa-fit';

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
    return findHexaFitLevel(levelNumber);
  }

  public static allOfficialLevels(): readonly HexaFitLevelConfig[] {
    return HEXA_FIT_LEVELS;
  }
}

export class FitTestAPI {
  private factory!: HexaFitVariantFactory;
  private engine!: GameEngine<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>>;
  private lastOutcome?: MoveOutcome<FitState<HexCoord, HexDirection>>;
  private elapsedSeconds = 0;

  public givenLevel(level: HexaFitLevelConfig = FitLevelMother.simpleSevenCellHoneycomb()): this {
    this.elapsedSeconds = 0;
    this.factory = new HexaFitVariantFactory({
      level,
      getElapsedSeconds: () => this.elapsedSeconds,
    });
    this.engine = new GameEngine<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>>({
      rules: this.factory.createRules(),
      scoring: this.factory.createScoringPolicy(),
      undoLimit: this.factory.createUndoLimit(),
    });
    this.engine.start(this.factory.createInitialState());
    return this;
  }

  public givenElapsedSeconds(seconds: number): this {
    this.elapsedSeconds = seconds;
    return this;
  }

  public whenPieceIsPlaced(pieceId: string, q: number, r: number, rotationSteps?: number): this {
    const move: FitMove<HexCoord> =
      rotationSteps === undefined
        ? { kind: 'place', pieceId, anchor: new HexCoord(q, r) }
        : { kind: 'place', pieceId, anchor: new HexCoord(q, r), rotationSteps };
    this.lastOutcome = this.engine.applyMove(move);
    return this;
  }

  public whenPieceIsRotatedInTray(pieceId: string, steps = 1): this {
    this.lastOutcome = this.engine.applyMove({
      kind: 'rotate-tray',
      pieceId,
      steps,
    });
    return this;
  }

  public whenPlacedPieceIsRemoved(pieceId: string): this {
    this.lastOutcome = this.engine.applyMove({
      kind: 'remove',
      pieceId,
    });
    return this;
  }

  public whenUndoIsExecuted(): this {
    this.lastOutcome = this.engine.undo();
    return this;
  }

  public whenRedoIsExecuted(): this {
    this.lastOutcome = this.engine.redo();
    return this;
  }

  public get state(): FitState<HexCoord, HexDirection> {
    return this.engine.getState();
  }

  public get outcome(): MoveOutcome<FitState<HexCoord, HexDirection>> | undefined {
    return this.lastOutcome;
  }

  public get canUndo(): boolean {
    return this.engine.canUndo();
  }

  public get canRedo(): boolean {
    return this.engine.canRedo();
  }

  public get progressModel() {
    return this.factory.createProgressModel();
  }

  public get pieceSource() {
    return this.factory.createPieceSource();
  }

  public getPieceInTray(pieceId: string): FitPiece<HexCoord> | undefined {
    return this.state.trayPieces.find((piece) => piece.id === pieceId);
  }

  public static isConnected(coords: readonly { readonly q: number; readonly r: number }[]): boolean {
    if (coords.length === 0) return false;
    const topology = new HexTopology();
    const coordMap = new Map<string, HexCoord>();
    for (const c of coords) {
      const hex = new HexCoord(c.q, c.r);
      if (coordMap.has(hex.key)) return false;
      coordMap.set(hex.key, hex);
    }
    const visited = new Set<string>();
    const first = coordMap.values().next().value as HexCoord;
    const queue: HexCoord[] = [first];
    visited.add(first.key);
    while (queue.length > 0) {
      const current = queue.shift() as HexCoord;
      for (const neighbor of topology.getNeighbors(current)) {
        if (coordMap.has(neighbor.key) && !visited.has(neighbor.key)) {
          visited.add(neighbor.key);
          queue.push(neighbor);
        }
      }
    }
    return visited.size === coordMap.size;
  }
}

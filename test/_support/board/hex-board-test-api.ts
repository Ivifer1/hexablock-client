import { HexBoard } from '../../../src/domain/board/hex-board';
import { HexAxis } from '../../../src/domain/topology/hex-direction';
import { BoardMother } from '../board-mother';
import { createFakeCell, FakeCell } from '../fake-cell';
import { HexCoordMother } from '../topology/hex-coord-mother';

export interface BoardSummary {
  readonly cellCount: number;
  readonly occupiedCount: number;
  readonly emptyCount: number;
  readonly isFull: boolean;
}

export interface LineCellSummary {
  readonly q: number;
  readonly r: number;
  readonly s: number;
  readonly key: string;
}

/**
 * HexBoardTestAPI (Layer 2 Testing API)
 *
 * Encapsulates HexBoard construction, transitions, axis line extraction,
 * and observable state summaries for clean Layer 1 aggregate tests.
 */
export class HexBoardTestAPI {
  private initialBoard?: HexBoard<FakeCell>;
  private currentBoard?: HexBoard<FakeCell>;
  private extractedLines: readonly (readonly LineCellSummary[])[] = [];
  private capturedError?: Error;

  private constructor() {}

  public static create(): HexBoardTestAPI {
    return new HexBoardTestAPI();
  }

  public givenEmptyRadius2Arena(): this {
    const board = BoardMother.aRadius2Board<FakeCell>();
    this.initialBoard = board;
    this.currentBoard = board;
    return this;
  }

  public givenArenaWithOccupiedCell(q: number, r: number, id: string): this {
    const board = BoardMother.aRadius2Board<FakeCell>().setCell(
      HexCoordMother.coord(q, r),
      createFakeCell(id),
    );
    this.initialBoard = board;
    this.currentBoard = board;
    return this;
  }

  public givenArenaWithTwoOccupiedCells(): this {
    const board = BoardMother.aRadius2Board<FakeCell>()
      .setCell(HexCoordMother.origin(), createFakeCell('c1'))
      .setCell(HexCoordMother.diagonalInside(), createFakeCell('c2'));
    this.initialBoard = board;
    this.currentBoard = board;
    return this;
  }

  public givenFullyOccupiedRadius2Arena(): this {
    const board = BoardMother.aPopulatedRadius2Board();
    this.initialBoard = board;
    this.currentBoard = board;
    return this;
  }

  public whenPlacingCellAt(q: number, r: number, id: string): this {
    this.capturedError = undefined;
    const base = this.requireCurrent();
    this.initialBoard = base;
    this.currentBoard = base.setCell(HexCoordMother.coord(q, r), createFakeCell(id));
    return this;
  }

  public whenAttemptingPlacementOutsideArena(id: string): this {
    this.capturedError = undefined;
    try {
      this.currentBoard = this.requireCurrent().setCell(
        HexCoordMother.outsideArena(),
        createFakeCell(id),
      );
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenClearingCellAt(q: number, r: number): this {
    const base = this.requireCurrent();
    this.initialBoard = base;
    this.currentBoard = base.clearCell(HexCoordMother.coord(q, r));
    return this;
  }

  public whenClearingEntireArena(): this {
    const base = this.requireCurrent();
    this.initialBoard = base;
    this.currentBoard = base.clear();
    return this;
  }

  public whenExtractingLinesAlongQAxis(): this {
    return this.extractLines(HexAxis.Q_AXIS);
  }

  public whenExtractingLinesAlongRAxis(): this {
    return this.extractLines(HexAxis.R_AXIS);
  }

  public whenExtractingLinesAlongSAxis(): this {
    return this.extractLines(HexAxis.S_AXIS);
  }

  private extractLines(axis: HexAxis): this {
    const lines = this.requireCurrent().getLinesOnAxis(axis);
    this.extractedLines = lines.map((line) =>
      line.map((cell) => ({
        q: cell.coord.q,
        r: cell.coord.r,
        s: cell.coord.s,
        key: cell.coord.key,
      })),
    );
    return this;
  }

  public get previousSummary(): BoardSummary {
    return this.summarize(this.requireInitial());
  }

  public get currentSummary(): BoardSummary {
    return this.summarize(this.requireCurrent());
  }

  public get isNewInstanceCreated(): boolean {
    return this.currentBoard !== this.initialBoard;
  }

  public cellIdAt(q: number, r: number, onInitial = false): string | undefined {
    const board = onInitial ? this.requireInitial() : this.requireCurrent();
    return board.getCell(HexCoordMother.coord(q, r))?.id;
  }

  public hasCellAt(q: number, r: number): boolean {
    return this.requireCurrent().hasCell(HexCoordMother.coord(q, r));
  }

  public isOccupiedAt(q: number, r: number): boolean {
    return this.requireCurrent().isOccupied(HexCoordMother.coord(q, r));
  }

  public isEmptyAt(q: number, r: number): boolean {
    return this.requireCurrent().isEmpty(HexCoordMother.coord(q, r));
  }

  public get occupiedEntriesSummary(): readonly { key: string; id: string }[] {
    return this.requireCurrent()
      .getOccupiedCells()
      .map((entry) => ({ key: entry.coord.key, id: entry.content.id }));
  }

  public get emptyCoordKeys(): readonly string[] {
    return this.requireCurrent()
      .getEmptyCoords()
      .map((coord) => coord.key);
  }

  public get lines(): readonly (readonly LineCellSummary[])[] {
    return this.extractedLines;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private summarize(board: HexBoard<FakeCell>): BoardSummary {
    return {
      cellCount: board.cellCount,
      occupiedCount: board.occupiedCount,
      emptyCount: board.emptyCount,
      isFull: board.isFull(),
    };
  }

  private requireInitial(): HexBoard<FakeCell> {
    if (!this.initialBoard) {
      throw new Error('Initial board not configured');
    }
    return this.initialBoard;
  }

  private requireCurrent(): HexBoard<FakeCell> {
    if (!this.currentBoard) {
      throw new Error('Current board not configured');
    }
    return this.currentBoard;
  }
}

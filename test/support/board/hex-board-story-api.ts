import { expect } from '@jest/globals';
import { HexBoardTestAPI } from '../../_support/board/hex-board-test-api';

interface ArenaInspection {
  readonly summary: {
    readonly cellCount: number;
    readonly occupiedCount: number;
    readonly emptyCount: number;
    readonly isFull: boolean;
  };
  readonly occupiedCells: readonly { readonly key: string; readonly id: string }[];
  readonly availablePositions: readonly string[];
  readonly samplePositions: {
    readonly hasOccupiedPosition: boolean;
    readonly hasOutsidePosition: boolean;
    readonly isSampleOccupied: boolean;
    readonly isSampleEmpty: boolean;
    readonly isOtherPositionOccupied: boolean;
    readonly isOtherPositionEmpty: boolean;
  };
}

/** Business-language scenarios backed by fresh board Object Mother examples. */
export class HexBoardStoryAPI {
  private readonly board = HexBoardTestAPI.create();
  private inspection?: ArenaInspection;

  public static create(): HexBoardStoryAPI {
    return new HexBoardStoryAPI();
  }

  public givenEmptyArena(): this {
    this.board.givenEmptyRadius2Arena();
    return this;
  }

  public givenArenaWithCell(q: number, r: number, id: string): this {
    this.board.givenArenaWithOccupiedCell(q, r, id);
    return this;
  }

  public givenArenaWithTwoCells(): this {
    this.board.givenArenaWithTwoOccupiedCells();
    return this;
  }

  public givenFullArena(): this {
    this.board.givenFullyOccupiedRadius2Arena();
    return this;
  }

  public whenPlacingCell(): this {
    this.board.whenPlacingCellAt(0, 0, 'center-cell');
    return this;
  }

  public whenPlacingOutsideArena(): this {
    this.board.whenAttemptingPlacementOutsideArena('outside-cell');
    return this;
  }

  public whenClearingCell(): this {
    this.board.whenClearingCellAt(1, -1);
    return this;
  }

  public whenClearingArena(): this {
    this.board.whenClearingEntireArena();
    return this;
  }

  public whenInspectingArena(): this {
    this.inspection = {
      summary: this.board.currentSummary,
      occupiedCells: this.board.occupiedEntriesSummary,
      availablePositions: this.board.emptyCoordKeys,
      samplePositions: {
        hasOccupiedPosition: this.board.hasCellAt(1, 0),
        hasOutsidePosition: this.board.hasCellAt(5, 5),
        isSampleOccupied: this.board.isOccupiedAt(1, 0),
        isSampleEmpty: this.board.isEmptyAt(1, 0),
        isOtherPositionOccupied: this.board.isOccupiedAt(0, 1),
        isOtherPositionEmpty: this.board.isEmptyAt(0, 1),
      },
    };
    return this;
  }

  public whenListingQAxisLines(): this {
    this.board.whenExtractingLinesAlongQAxis();
    return this;
  }

  public whenListingRAxisLines(): this {
    this.board.whenExtractingLinesAlongRAxis();
    return this;
  }

  public whenListingSAxisLines(): this {
    this.board.whenExtractingLinesAlongSAxis();
    return this;
  }

  public thenArenaIsEmpty(): void {
    expect(this.requireInspection().summary).toEqual({
      cellCount: 19,
      occupiedCount: 0,
      emptyCount: 19,
      isFull: false,
    });
    expect(this.requireInspection().occupiedCells).toHaveLength(0);
    expect(this.requireInspection().availablePositions).toHaveLength(19);
  }

  public thenPlacementIsRejectedOutsideArena(): void {
    expect(this.board.errorMessage).toMatch(/outside/i);
  }

  public thenPlacementCreatesANewSnapshot(): void {
    expect(this.board.isNewInstanceCreated).toBe(true);
    expect(this.board.cellIdAt(0, 0, true)).toBeUndefined();
    expect(this.board.previousSummary.occupiedCount).toBe(0);
    expect(this.board.cellIdAt(0, 0)).toBe('center-cell');
    expect(this.board.currentSummary).toEqual({
      cellCount: 19,
      occupiedCount: 1,
      emptyCount: 18,
      isFull: false,
    });
  }

  public thenClearingCreatesANewSnapshot(): void {
    expect(this.board.isNewInstanceCreated).toBe(true);
    expect(this.board.cellIdAt(1, -1, true)).toBe('c1');
    expect(this.board.previousSummary.occupiedCount).toBe(1);
    expect(this.board.cellIdAt(1, -1)).toBeUndefined();
    expect(this.board.currentSummary).toEqual({
      cellCount: 19,
      occupiedCount: 0,
      emptyCount: 19,
      isFull: false,
    });
  }

  public thenArenaIsClearedWithoutChangingPriorSnapshot(): void {
    expect(this.board.previousSummary.isFull).toBe(true);
    expect(this.board.currentSummary).toEqual({
      cellCount: 19,
      occupiedCount: 0,
      emptyCount: 19,
      isFull: false,
    });
  }

  public thenOccupancyMatchesCellAvailability(): void {
    const positions = this.requireInspection().samplePositions;
    expect(positions.hasOccupiedPosition).toBe(true);
    expect(positions.hasOutsidePosition).toBe(false);
    expect(positions.isSampleOccupied).toBe(true);
    expect(positions.isSampleEmpty).toBe(false);
    expect(positions.isOtherPositionOccupied).toBe(false);
    expect(positions.isOtherPositionEmpty).toBe(true);
  }

  public thenArenaIsFull(): void {
    expect(this.requireInspection().summary).toEqual({
      cellCount: 19,
      occupiedCount: 19,
      emptyCount: 0,
      isFull: true,
    });
    expect(this.requireInspection().availablePositions).toHaveLength(0);
    expect(this.requireInspection().occupiedCells).toHaveLength(19);
  }

  public thenOccupiedAndEmptyCellsAreDisjoint(): void {
    expect(this.requireInspection().occupiedCells).toHaveLength(2);
    expect(this.requireInspection().occupiedCells).toEqual(expect.arrayContaining([
      { key: '0,0', id: 'c1' },
      { key: '1,-1', id: 'c2' },
    ]));
    expect(this.requireInspection().availablePositions).toHaveLength(17);
    expect(this.requireInspection().availablePositions).not.toContain('0,0');
    expect(this.requireInspection().availablePositions).not.toContain('1,-1');
  }

  public thenQAxisLinesCoverTheArena(): void {
    this.thenAxisLinesCoverTheArena(0);
  }

  public thenRAxisLinesCoverTheArena(): void {
    this.thenAxisLinesCoverTheArena(1);
  }

  public thenSAxisLinesCoverTheArena(): void {
    this.thenAxisLinesCoverTheArena(2);
  }

  public thenQAxisCellsAreOrdered(): void {
    const lines = this.board.lines;
    for (const line of lines) {
      for (let index = 0; index < line.length - 1; index += 1) {
        expect(line[index].q).toBeLessThan(line[index + 1].q);
      }
    }
  }

  private thenAxisLinesCoverTheArena(axis: 0 | 1 | 2): void {
    const lines = this.board.lines;
    expect(lines).toHaveLength(5);
    expect(lines.reduce((sum, line) => sum + line.length, 0)).toBe(19);

    for (const line of lines) {
      const coordinate = axis === 0 ? line[0].r : axis === 1 ? line[0].q : line[0].s;
      const followsAxis = line.every((cell) => {
        const candidate = axis === 0 ? cell.r : axis === 1 ? cell.q : cell.s;
        return candidate === coordinate;
      });
      expect(followsAxis).toBe(true);
    }
  }

  private requireInspection(): ArenaInspection {
    if (!this.inspection) {
      throw new Error('Inspect the arena before asserting its positions.');
    }

    return this.inspection;
  }
}

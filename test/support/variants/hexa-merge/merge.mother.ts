import { BoardBuilder } from '../../../../src/domain/board/board-builder';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import { HexDirection } from '../../../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../../../src/domain/topology/hex-geometry-factory';
import {
  MergeTile,
  type HexaMergeRulesConfig,
  type MergeState,
} from '../../../../src/domain/variants/hexa-merge';

export interface TilePlacement {
  readonly q: number;
  readonly r: number;
  readonly value: number;
}
export interface MergeExample {
  readonly tiles: readonly TilePlacement[];
  readonly seed: number;
  readonly spawn?: readonly number[];
  readonly config?: HexaMergeRulesConfig;
  readonly direction: HexDirection;
  readonly previousMoves: readonly HexDirection[];
}

/** Fresh arrangements only; slide, merge, scoring and status rules remain production-owned. */
export class MergeMother {
  public static east() { return HexDirection.EAST; }
  public static west() { return HexDirection.WEST; }
  public static northeast() { return HexDirection.NORTHEAST; }
  public static southwest() { return HexDirection.SOUTHWEST; }
  public static northwest() { return HexDirection.NORTHWEST; }
  public static southeast() { return HexDirection.SOUTHEAST; }
  public static centerTile(direction: HexDirection): MergeExample {
    return {
      tiles: [{ q: 0, r: 0, value: 2 }], seed: 7, spawn: [4],
      direction, previousMoves: [],
    };
  }
  public static blockedEast(): MergeExample {
    return { ...this.centerTile(HexDirection.EAST), tiles: [{ q: 2, r: 0, value: 2 }] };
  }
  public static twoPairs(): MergeExample {
    return {
      ...this.centerTile(HexDirection.EAST), spawn: [2],
      tiles: [
        { q: 0, r: 0, value: 2 }, { q: 1, r: 0, value: 2 },
        { q: -1, r: 1, value: 4 }, { q: 0, r: 1, value: 4 },
      ],
    };
  }
  public static nearTarget(stopOnTarget: boolean): MergeExample {
    return {
      ...this.centerTile(HexDirection.EAST), spawn: [2],
      tiles: [{ q: 0, r: 0, value: 1024 }, { q: 1, r: 0, value: 1024 }],
      config: { stopOnTarget, milestoneTarget: 2048 },
    };
  }
  public static chainAfter(previousTurns: number): MergeExample {
    return {
      ...this.centerTile(HexDirection.WEST), spawn: [2, 2, 2, 2],
      tiles: [
        { q: -2, r: 0, value: 2 }, { q: -1, r: 0, value: 2 },
        { q: 0, r: 0, value: 4 }, { q: 1, r: 0, value: 8 },
        { q: 2, r: 0, value: 16 },
      ],
      previousMoves: Array.from({ length: previousTurns }, () => HexDirection.WEST),
    };
  }
  public static unrelatedPair(): MergeExample {
    return {
      ...this.centerTile(HexDirection.NORTHEAST), spawn: [16, 16],
      tiles: [
        { q: -2, r: 0, value: 2 }, { q: -1, r: 0, value: 2 },
        { q: 0, r: -2, value: 8 }, { q: 0, r: -1, value: 8 },
      ],
      previousMoves: [HexDirection.WEST],
    };
  }
  public static secondMove(): MergeExample {
    return { ...this.twoMovesPlayed(), previousMoves: [HexDirection.EAST], direction: HexDirection.WEST };
  }
  public static twoMovesPlayed(): MergeExample {
    return {
      ...this.centerTile(HexDirection.EAST), seed: 777, spawn: undefined,
      tiles: [
        { q: -1, r: 0, value: 2 }, { q: 0, r: 0, value: 2 },
        { q: 0, r: 1, value: 4 },
      ],
      previousMoves: [HexDirection.EAST, HexDirection.WEST],
    };
  }
  public static moveToReplay(): MergeExample {
    return {
      ...this.centerTile(HexDirection.EAST), seed: 2026, spawn: undefined,
      tiles: [{ q: -1, r: 0, value: 2 }, { q: 0, r: 0, value: 2 }],
      previousMoves: [HexDirection.EAST],
    };
  }
  public static nearDefeat(): MergeExample {
    const board = this.emptyBoard();
    const tiles: TilePlacement[] = [];
    const center = [16, 32, 64, 128];
    const palette = [2, 4, 8];
    for (const coord of board.shape.allCoords()) {
      if (coord.r === 0 && coord.q === 2) continue;
      const value = coord.r === 0
        ? center[coord.q + 2]
        : palette[(((coord.q - coord.r) % 3) + 3) % 3];
      tiles.push({ q: coord.q, r: coord.r, value });
    }
    return { ...this.centerTile(HexDirection.EAST), tiles, spawn: [256] };
  }
  public static emptyBoard() {
    return BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(new HexGeometryFactory())
      .withRegularShape(2).build();
  }
  public static state(tiles: readonly TilePlacement[]): MergeState<HexCoord, HexDirection> {
    let board = this.emptyBoard();
    for (const tile of tiles) {
      board = board.setCell(new HexCoord(tile.q, tile.r), new MergeTile(tile.value));
    }
    return Object.freeze({
      board, score: 0, moveCount: 0, status: GameStatus.PLAYING,
      highestTile: Math.max(0, ...tiles.map((tile) => tile.value)),
      unlockedMilestones: Object.freeze([]), lastTurnMergeScore: 0, mergeChainCount: 0,
      lastMovements: Object.freeze([]), lastMergedKeys: Object.freeze([]),
      lastSpawnedKey: null, lastMilestoneReached: null,
    });
  }
}

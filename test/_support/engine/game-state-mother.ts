import { BoardMother } from '../board-mother';
import { createFakeCell } from '../fake-cell';
import { createFakeGameState, FakeGameState, FakeMove } from '../fake-game-state';
import { HexCoordMother } from '../topology/hex-coord-mother';

/**
 * GameStateMother (Layer 2 Object Mother)
 *
 * Supplies fresh, named FakeGameState and FakeMove examples for engine scenarios.
 */
export class GameStateMother {
  public static freshArena(targetScore?: number): FakeGameState {
    return createFakeGameState({
      board: BoardMother.aRadius2Board(),
      score: 0,
      moveCount: 0,
      targetScore,
    });
  }

  public static nearlyWonArena(currentScore: number, targetScore: number): FakeGameState {
    return createFakeGameState({
      board: BoardMother.aRadius2Board(),
      score: currentScore,
      moveCount: 1,
      targetScore,
    });
  }

  public static oneCellRemainingArena(): FakeGameState {
    const fullBoard = BoardMother.aPopulatedRadius2Board();
    const boardWithOneGap = fullBoard.clearCell(HexCoordMother.origin());
    return createFakeGameState({
      board: boardWithOneGap,
      score: 18,
      moveCount: 18,
    });
  }

  public static arenaReadyForCombo(targetScore?: number): FakeGameState {
    let board = BoardMother.aRadius2Board();
    board = board.setCell(HexCoordMother.origin(), createFakeCell('c1', 5));
    board = board.setCell(HexCoordMother.eastNeighbor(), createFakeCell('c2', 5));
    return createFakeGameState({
      board,
      score: 10,
      moveCount: 2,
      targetScore,
    });
  }

  public static moveAt(q: number, r: number, id: string, value: number): FakeMove {
    return Object.freeze({
      coord: HexCoordMother.coord(q, r),
      cell: createFakeCell(id, value),
    });
  }
}

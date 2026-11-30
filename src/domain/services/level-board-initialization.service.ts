import type { Board } from '../board/board';
import { BoardBuilder } from '../board/board-builder';
import type { Level } from '../level/level';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';

/**
 * LevelBoardInitializationService<TCell, TPiece, TCoord, TDirection> (Domain Service - DDD)
 *
 * Stateless domain service with a single public method (`execute`) that bridges
 * the Level Aggregate Root and the Board Aggregate Root: takes a Level blueprint
 * and an ITopology, and builds the initial immutable Board via BoardBuilder.
 */
export class LevelBoardInitializationService<
  TCell,
  TPiece,
  TCoord extends ICoord,
  TDirection,
> {
  /**
   * Builds the initial immutable Board from a Level's shape and initial cells.
   */
  public execute(
    level: Level<TCell, TPiece, TCoord>,
    topology: ITopology<TCoord, TDirection>,
  ): Board<TCell, TCoord, TDirection> {
    const builder = BoardBuilder.create<TCell, TCoord, TDirection>()
      .withShape(level.shape)
      .withTopology(topology);

    for (const entry of level.initialCells) {
      builder.withCell(entry.coord, entry.content);
    }

    return builder.build();
  }
}

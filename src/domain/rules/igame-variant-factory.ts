import type { UndoLimit } from '../engine/undo-limit';
import type { IPieceSource } from '../pieces/ipiece-source';
import type { IRandom } from '../random/irandom';
import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';
import type { BaseGameState } from './game-state';
import type { IGameRules } from './igame-rules';
import type { IProgressModel } from './iprogress-model';
import type { IScoringPolicy } from './iscoring-policy';

/**
 * IGameVariantFactory<TCell, TMove, TState, TPiece, TCoord, TDirection> (GoF Abstract Factory - C-006)
 *
 * Produces a coherent family of domain strategies and geometry objects for a
 * single game variant (shape, topology, rules, scoring, piece source, undo policy,
 * and progress model) so the generic engine and use cases never instantiate
 * concrete variant classes directly.
 */
// Constraints ensure every variant state extends BaseGameState and every grid
// coordinate implements ICoord for generic Board/BoardBuilder compatibility.
export interface IGameVariantFactory<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
  TPiece,
  TCoord extends ICoord,
  TDirection,
> {
  createBoardShape(): IBoardShape<TCoord>;
  createTopology(): ITopology<TCoord, TDirection>;
  createRules(random?: IRandom): IGameRules<TCell, TMove, TState>;
  createScoringPolicy(): IScoringPolicy<TState>;
  createPieceSource(random?: IRandom): IPieceSource<TPiece>;
  createUndoLimit(): UndoLimit;
  createProgressModel(): IProgressModel<TState>;
}

import type { BoardViewDTO } from '../../value-objects/board-view.dto';

export interface IBoardOutputPort<TCellVisual = unknown> {
  presentBoard(view: BoardViewDTO<TCellVisual>): void;
}

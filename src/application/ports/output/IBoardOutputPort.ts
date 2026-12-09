import type { BoardViewDTO } from '../../dtos/board-view.dto';

export interface IBoardOutputPort<TCellVisual = unknown> {
  presentBoard(view: BoardViewDTO<TCellVisual>): void;
}

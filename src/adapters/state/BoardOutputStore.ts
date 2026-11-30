import type { IBoardOutputPort } from '../../application/ports/output/IBoardOutputPort';
import type { BoardViewDTO } from '../../application/value-objects/board-view.dto';
import { ObservableViewStore } from './ObservableViewStore';

export class BoardOutputStore<TCellVisual = unknown> implements IBoardOutputPort<TCellVisual> {
  private readonly store = new ObservableViewStore<BoardViewDTO<TCellVisual>>();

  public get current(): BoardViewDTO<TCellVisual> | undefined {
    return this.store.current;
  }

  public presentBoard(view: BoardViewDTO<TCellVisual>): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: BoardViewDTO<TCellVisual>) => void): () => void {
    return this.store.subscribe(listener);
  }
}

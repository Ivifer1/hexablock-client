import type { GamePlayViewDTO } from '../../application/dtos';
import type { IGamePlayOutputPort } from '../../application/ports/output/IGamePlayOutputPort';
import { ObservableViewStore } from './ObservableViewStore';

export class GamePlayOutputStore implements IGamePlayOutputPort {
  private readonly store = new ObservableViewStore<GamePlayViewDTO>();

  public get current(): GamePlayViewDTO | undefined {
    return this.store.current;
  }

  public present(view: GamePlayViewDTO): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: GamePlayViewDTO) => void): () => void {
    return this.store.subscribe(listener);
  }
}

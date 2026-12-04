import type { SortPlayViewDTO } from '../../application/dtos';
import type { ISortGamePlayOutputPort } from '../../application/ports';
import { ObservableViewStore } from './ObservableViewStore';

export class SortPlayOutputStore implements ISortGamePlayOutputPort {
  private readonly store = new ObservableViewStore<SortPlayViewDTO>();

  public get current(): SortPlayViewDTO | undefined {
    return this.store.current;
  }

  public present(view: SortPlayViewDTO): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: SortPlayViewDTO) => void): () => void {
    return this.store.subscribe(listener);
  }
}

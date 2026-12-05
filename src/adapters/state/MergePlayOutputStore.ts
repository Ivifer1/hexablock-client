import type { MergePlayViewDTO } from '../../application/dtos/merge-gameplay.dto';
import type { IMergeGamePlayOutputPort } from '../../application/ports/output/IMergeGamePlayOutputPort';
import { ObservableViewStore } from './ObservableViewStore';

export class MergePlayOutputStore implements IMergeGamePlayOutputPort {
  private readonly store = new ObservableViewStore<MergePlayViewDTO>();

  public get current(): MergePlayViewDTO | undefined {
    return this.store.current;
  }

  public present(view: MergePlayViewDTO): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: MergePlayViewDTO) => void): () => void {
    return this.store.subscribe(listener);
  }
}

import type { FitPlayViewDTO } from '../../application/dtos';
import type { IFitGamePlayOutputPort } from '../../application/ports';
import { ObservableViewStore } from './ObservableViewStore';

export class FitPlayOutputStore implements IFitGamePlayOutputPort {
  private readonly store = new ObservableViewStore<FitPlayViewDTO>();

  public get current(): FitPlayViewDTO | undefined {
    return this.store.current;
  }

  public present(view: FitPlayViewDTO): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: FitPlayViewDTO) => void): () => void {
    return this.store.subscribe(listener);
  }
}

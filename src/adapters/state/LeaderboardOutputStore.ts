import type { LeaderboardViewDTO } from '../../application/dtos';
import type { ILeaderboardOutputPort } from '../../application/ports/output';
import { ObservableViewStore } from './ObservableViewStore';

export class LeaderboardOutputStore implements ILeaderboardOutputPort {
  private readonly store = new ObservableViewStore<LeaderboardViewDTO>();

  public get current(): LeaderboardViewDTO | undefined {
    return this.store.current;
  }

  public render(view: LeaderboardViewDTO): void {
    this.store.publish(view);
  }

  public subscribe(listener: (view: LeaderboardViewDTO) => void): () => void {
    return this.store.subscribe(listener);
  }
}

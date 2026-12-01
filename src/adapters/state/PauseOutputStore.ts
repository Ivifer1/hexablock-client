import type { IPauseOutputPort } from '../../application/ports/output';
import type { PauseViewDTO } from '../../application/value-objects';
import { ObservableViewStore } from './ObservableViewStore';

export class PauseOutputStore
  extends ObservableViewStore<PauseViewDTO>
  implements IPauseOutputPort
{
  public presentPause(view: PauseViewDTO): void {
    this.publish(view);
  }
}

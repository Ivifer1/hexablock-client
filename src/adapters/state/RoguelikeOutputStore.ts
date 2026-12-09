import type { RoguelikeViewDTO } from '../../application/dtos';
import type { IRoguelikeOutputPort } from '../../application/ports/output';
import { ObservableViewStore } from './ObservableViewStore';

export class RoguelikeOutputStore
  extends ObservableViewStore<RoguelikeViewDTO>
  implements IRoguelikeOutputPort
{
  public presentRoguelike(view: RoguelikeViewDTO): void {
    this.publish(view);
  }
}

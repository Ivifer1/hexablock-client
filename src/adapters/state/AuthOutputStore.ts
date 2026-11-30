import type { IAuthOutputPort } from '../../application/ports/output';
import type { AuthViewDTO } from '../../application/dtos';
import { ObservableViewStore } from './ObservableViewStore';

export class AuthOutputStore
  extends ObservableViewStore<AuthViewDTO>
  implements IAuthOutputPort
{
  public presentAuth(view: AuthViewDTO): void {
    this.publish(view);
  }
}

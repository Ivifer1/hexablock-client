import type { AuthViewDTO } from '../../value-objects';

export interface IAuthOutputPort {
  presentAuth(view: AuthViewDTO): void;
}

import type { AuthViewDTO } from '../../dtos';

export interface IAuthOutputPort {
  presentAuth(view: AuthViewDTO): void;
}

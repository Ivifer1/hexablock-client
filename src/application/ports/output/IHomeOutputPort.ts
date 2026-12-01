import type { HomeViewDTO } from '../../dtos/home.dto';

export interface IHomeOutputPort {
  presentHome(view: HomeViewDTO): void;
}

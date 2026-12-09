import type { PauseViewDTO } from '../../dtos';

export interface IPauseOutputPort {
  presentPause(view: PauseViewDTO): void;
}

import type { PauseViewDTO } from '../../value-objects';

export interface IPauseOutputPort {
  presentPause(view: PauseViewDTO): void;
}

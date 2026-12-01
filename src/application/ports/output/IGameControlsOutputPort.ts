import type { GameControlsDTO } from '../../dtos/game-controls.dto';

export interface IGameControlsOutputPort {
  presentControls(view: GameControlsDTO): void;
}

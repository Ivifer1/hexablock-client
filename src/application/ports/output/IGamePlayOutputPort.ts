import type { GamePlayViewDTO } from '../../dtos/gameplay.dto';

export interface IGamePlayOutputPort {
  present(view: GamePlayViewDTO): void;
}

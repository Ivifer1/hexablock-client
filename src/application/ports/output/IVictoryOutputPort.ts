import type { VictoryViewDTO } from '../../dtos/victory.dto';

export interface IVictoryOutputPort {
  presentVictory(view: VictoryViewDTO): void;
}

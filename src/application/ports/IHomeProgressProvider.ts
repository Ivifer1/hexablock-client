import type { GameModeDescriptor } from '../modes/game-mode-descriptor';
import type { HomeProgressDTO } from '../dtos/home.dto';

export interface IHomeProgressProvider {
  getProgress(descriptor: GameModeDescriptor): HomeProgressDTO;
}

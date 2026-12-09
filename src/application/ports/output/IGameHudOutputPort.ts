import type { GameHudDTO } from '../../dtos/game-hud.dto';

export interface IGameHudOutputPort {
  presentHud(view: GameHudDTO): void;
}

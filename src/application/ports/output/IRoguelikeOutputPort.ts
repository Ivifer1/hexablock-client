import type { RoguelikeViewDTO } from '../../dtos/roguelike.dto';

export interface IRoguelikeOutputPort {
  presentRoguelike(view: RoguelikeViewDTO): void;
}

import type { DefeatViewDTO } from '../../dtos/defeat.dto';

export interface IDefeatOutputPort {
  presentDefeat(view: DefeatViewDTO): void;
}

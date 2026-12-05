import type { MergePlayViewDTO } from '../../dtos/merge-gameplay.dto';

export interface IMergeGamePlayOutputPort {
  present(view: MergePlayViewDTO): void;
}

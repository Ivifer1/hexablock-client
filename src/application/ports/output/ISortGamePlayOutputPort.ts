import type { SortPlayViewDTO } from '../../dtos/sort-gameplay.dto';

export interface ISortGamePlayOutputPort {
  present(view: SortPlayViewDTO): void;
}

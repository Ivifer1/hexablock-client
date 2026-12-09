import type { FitPlayViewDTO } from '../../dtos/fit-gameplay.dto';

export interface IFitGamePlayOutputPort {
  present(view: FitPlayViewDTO): void;
}

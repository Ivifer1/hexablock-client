import type { LevelSelectionViewDTO } from '../../dtos/level-selection.dto';

export interface ILevelSelectionOutputPort {
  presentLevelSelection(view: LevelSelectionViewDTO): void;
}

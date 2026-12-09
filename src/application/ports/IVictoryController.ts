import type { VictoryAction } from '../dtos';

export interface IVictoryController {
  executeAction(action: VictoryAction): void;
  goBack(): void;
}

import type { VictoryAction } from '../value-objects';

export interface IVictoryController {
  executeAction(action: VictoryAction): void;
  goBack(): void;
}

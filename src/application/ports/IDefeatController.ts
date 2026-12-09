import type { DefeatAction } from '../dtos';

export interface IDefeatController {
  executeAction(action: DefeatAction): void;
  goBack(): void;
}

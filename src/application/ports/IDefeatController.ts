import type { DefeatAction } from '../value-objects';

export interface IDefeatController {
  executeAction(action: DefeatAction): void;
  goBack(): void;
}

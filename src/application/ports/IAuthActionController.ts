import type { AuthScreenMode } from '../value-objects';

export interface IAuthActionController {
  submit(): Promise<void>;
  switchMode(mode: AuthScreenMode): void;
  continueAsGuest(): void;
  goBack(): void;
}

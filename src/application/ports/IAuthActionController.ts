import type { AuthScreenMode } from '../dtos';

export interface IAuthActionController {
  submit(): Promise<void>;
  switchMode(mode: AuthScreenMode): void;
  continueAsGuest(): void;
  goBack(): void;
}

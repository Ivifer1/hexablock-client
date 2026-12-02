import type { AuthEntryOrigin } from '../dtos';

export interface IAuthNavigationPort {
  returnToOrigin(origin: AuthEntryOrigin): void;
  continueAsGuest(): void;
}

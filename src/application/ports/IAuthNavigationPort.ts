import type { AuthEntryOrigin } from '../value-objects';

export interface IAuthNavigationPort {
  returnToOrigin(origin: AuthEntryOrigin): void;
  continueAsGuest(): void;
}

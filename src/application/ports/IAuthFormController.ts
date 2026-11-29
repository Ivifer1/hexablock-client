import type { AuthFieldName } from '../value-objects';

export interface IAuthFormController {
  setIdentifier(value: string): void;
  setPassword(value: string): void;
  setConfirmPassword(value: string): void;
  validateField(field: AuthFieldName): void;
  togglePasswordVisibility(): void;
  toggleConfirmPasswordVisibility(): void;
}

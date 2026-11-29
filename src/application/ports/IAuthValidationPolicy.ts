import type { AuthFieldName, AuthScreenMode } from '../value-objects';

export interface AuthFormFields {
  readonly identifier: string;
  readonly password: string;
  readonly confirmPassword: string;
}

export interface AuthFieldValidationErrors {
  readonly identifier: string | null;
  readonly password: string | null;
  readonly confirmPassword: string | null;
}

export interface IAuthValidationPolicy {
  validateForm(mode: AuthScreenMode, fields: AuthFormFields): AuthFieldValidationErrors;
  validateField(
    mode: AuthScreenMode,
    field: AuthFieldName,
    fields: AuthFormFields,
  ): string | null;
}

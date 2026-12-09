import type {
  AuthFieldValidationErrors,
  AuthFormFields,
  IAuthValidationPolicy,
} from '../../application/ports';
import type { AuthFieldName, AuthScreenMode } from '../../application/dtos';

export const DEFAULT_MIN_PASSWORD_LENGTH = 8;
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export class DefaultAuthValidationPolicy implements IAuthValidationPolicy {
  public constructor(
    private readonly minPasswordLength: number = DEFAULT_MIN_PASSWORD_LENGTH,
  ) {}

  public validateForm(
    mode: AuthScreenMode,
    fields: AuthFormFields,
  ): AuthFieldValidationErrors {
    return {
      identifier: this.validateField(mode, 'identifier', fields),
      password: this.validateField(mode, 'password', fields),
      confirmPassword: this.validateField(mode, 'confirmPassword', fields),
    };
  }

  public validateField(
    mode: AuthScreenMode,
    field: AuthFieldName,
    fields: AuthFormFields,
  ): string | null {
    if (field === 'identifier') {
      return this.validateIdentifier(mode, fields.identifier);
    }

    if (field === 'password') {
      return this.validatePassword(mode, fields.password);
    }

    return this.validateConfirmPassword(mode, fields.password, fields.confirmPassword);
  }

  private validateIdentifier(mode: AuthScreenMode, identifier: string): string | null {
    const trimmed = identifier.trim();
    if (trimmed.length === 0) return 'common.error_empty';
    if (mode === 'REGISTER' && !USERNAME_PATTERN.test(trimmed)) {
      return 'register.error_invalid_username';
    }
    return null;
  }

  private validatePassword(mode: AuthScreenMode, password: string): string | null {
    if (password.length === 0) return 'common.error_empty';
    if (mode === 'REGISTER' && password.length < this.minPasswordLength) {
      return 'register.error_short';
    }
    return null;
  }

  private validateConfirmPassword(
    mode: AuthScreenMode,
    password: string,
    confirmPassword: string,
  ): string | null {
    if (mode !== 'REGISTER') return null;
    if (confirmPassword.length === 0) return 'common.error_empty';
    if (confirmPassword !== password) return 'register.error_mismatch';
    return null;
  }
}

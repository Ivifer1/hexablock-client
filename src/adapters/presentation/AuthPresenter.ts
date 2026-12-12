import type { IAuthOutputPort } from '../../application/ports/output';
import type {
  AuthFieldErrorMap,
  AuthViewDTO,
  I18nKeyDTO,
} from '../../application/dtos';
import type { AuthSnapshot } from './AuthStateHolder';
import { DEFAULT_MIN_PASSWORD_LENGTH } from './DefaultAuthValidationPolicy';

export interface IAuthPresenter {
  present(snapshot: AuthSnapshot): void;
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

function toI18nOrNull(key: string | null): I18nKeyDTO | null {
  return key ? { key } : null;
}

function computeCanSubmit(snapshot: AuthSnapshot): boolean {
  if (snapshot.status === 'SUBMITTING') return false;
  const hasBase =
    snapshot.identifier.trim().length > 0 && snapshot.password.length > 0;
  if (snapshot.mode === 'LOGIN') return hasBase;
  return hasBase && snapshot.confirmPassword.length > 0;
}

function resolveSubmitKey(snapshot: AuthSnapshot): string {
  const isRegister = snapshot.mode === 'REGISTER';
  if (snapshot.status === 'SUBMITTING') {
    return isRegister ? 'register.submitting' : 'login.submitting';
  }
  return isRegister ? 'register.submit' : 'login.submit';
}

function computeFieldSuccess(snapshot: AuthSnapshot): AuthFieldErrorMap {
  if (snapshot.mode !== 'REGISTER') {
    return { identifier: null, password: null, confirmPassword: null };
  }

  const trimmedIdentifier = snapshot.identifier.trim();
  const isIdentifierFormatValid = USERNAME_PATTERN.test(trimmedIdentifier);

  const identifierSuccess: I18nKeyDTO | null =
    !snapshot.fieldErrors.identifier &&
    isIdentifierFormatValid &&
    snapshot.usernameAvailability === 'AVAILABLE'
      ? { key: 'register.identifier_available' }
      : null;

  const passwordSuccess: I18nKeyDTO | null =
    !snapshot.fieldErrors.password &&
    snapshot.password.length >= DEFAULT_MIN_PASSWORD_LENGTH
      ? { key: 'register.password_valid' }
      : null;

  const confirmPasswordSuccess: I18nKeyDTO | null =
    !snapshot.fieldErrors.confirmPassword &&
    snapshot.confirmPassword.length > 0 &&
    snapshot.confirmPassword === snapshot.password
      ? { key: 'register.confirm_match' }
      : null;

  return {
    identifier: identifierSuccess,
    password: passwordSuccess,
    confirmPassword: confirmPasswordSuccess,
  };
}

export class AuthPresenter implements IAuthPresenter {
  public constructor(private readonly output: IAuthOutputPort) {}

  public present(snapshot: AuthSnapshot): void {
    const isRegister = snapshot.mode === 'REGISTER';
    const view: AuthViewDTO = {
      mode: snapshot.mode,
      origin: snapshot.origin,
      title: { key: isRegister ? 'register.title' : 'login.title' },
      subtitle: { key: isRegister ? 'register.subtitle' : 'login.subtitle' },
      backLabel: { key: 'common.back' },
      identifier: snapshot.identifier,
      password: snapshot.password,
      confirmPassword: snapshot.confirmPassword,
      isPasswordVisible: snapshot.isPasswordVisible,
      isConfirmPasswordVisible: snapshot.isConfirmPasswordVisible,
      status: snapshot.status,
      canSubmit: computeCanSubmit(snapshot),
      submitLabel: { key: resolveSubmitKey(snapshot) },
      switchModeLabel: {
        key: isRegister ? 'register.login_link' : 'login.register_link',
      },
      guestLabel: { key: 'login.guest' },
      showGuestAction: !isRegister,
      identifierHint: isRegister ? { key: 'register.identifier_hint' } : null,
      passwordHint: isRegister ? { key: 'register.password_hint' } : null,
      usernameAvailability: snapshot.usernameAvailability,
      fieldErrors: {
        identifier: toI18nOrNull(snapshot.fieldErrors.identifier),
        password: toI18nOrNull(snapshot.fieldErrors.password),
        confirmPassword: toI18nOrNull(snapshot.fieldErrors.confirmPassword),
      },
      fieldSuccess: computeFieldSuccess(snapshot),
      formError: toI18nOrNull(snapshot.formErrorKey),
    };

    this.output.presentAuth(view);
  }
}

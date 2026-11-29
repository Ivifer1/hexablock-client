import type { IAuthOutputPort } from '../../application/ports/output';
import type { AuthViewDTO, I18nKeyDTO } from '../../application/value-objects';
import type { AuthSnapshot } from './AuthStateHolder';

export interface IAuthPresenter {
  present(snapshot: AuthSnapshot): void;
}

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

export class AuthPresenter implements IAuthPresenter {
  public constructor(private readonly output: IAuthOutputPort) {}

  public present(snapshot: AuthSnapshot): void {
    const isRegister = snapshot.mode === 'REGISTER';
    const view: AuthViewDTO = {
      mode: snapshot.mode,
      origin: snapshot.origin,
      title: { key: isRegister ? 'register.title' : 'login.title' },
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
      passwordHint: isRegister ? { key: 'register.password_hint' } : null,
      fieldErrors: {
        identifier: toI18nOrNull(snapshot.fieldErrors.identifier),
        password: toI18nOrNull(snapshot.fieldErrors.password),
        confirmPassword: toI18nOrNull(snapshot.fieldErrors.confirmPassword),
      },
      formError: toI18nOrNull(snapshot.formErrorKey),
    };

    this.output.presentAuth(view);
  }
}

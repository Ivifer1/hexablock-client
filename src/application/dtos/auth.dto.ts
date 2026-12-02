import type { I18nKeyDTO } from './i18n-key.dto';

export type AuthScreenMode = 'LOGIN' | 'REGISTER';

export type AuthEntryOrigin = 'HOME' | 'SETTINGS';

export type AuthSubmissionStatus = 'IDLE' | 'SUBMITTING';

export type AuthFieldName = 'identifier' | 'password' | 'confirmPassword';

export interface AuthFieldErrorMap {
  readonly identifier: I18nKeyDTO | null;
  readonly password: I18nKeyDTO | null;
  readonly confirmPassword: I18nKeyDTO | null;
}

export interface AuthViewDTO {
  readonly mode: AuthScreenMode;
  readonly origin: AuthEntryOrigin;
  readonly title: I18nKeyDTO;
  readonly backLabel: I18nKeyDTO;
  readonly identifier: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly isPasswordVisible: boolean;
  readonly isConfirmPasswordVisible: boolean;
  readonly status: AuthSubmissionStatus;
  readonly canSubmit: boolean;
  readonly submitLabel: I18nKeyDTO;
  readonly switchModeLabel: I18nKeyDTO;
  readonly guestLabel: I18nKeyDTO;
  readonly showGuestAction: boolean;
  readonly passwordHint: I18nKeyDTO | null;
  readonly fieldErrors: AuthFieldErrorMap;
  readonly formError: I18nKeyDTO | null;
}

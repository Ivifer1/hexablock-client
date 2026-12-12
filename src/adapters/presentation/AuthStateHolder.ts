import type { AuthFieldValidationErrors } from '../../application/ports';
import type {
  AuthEntryOrigin,
  AuthScreenMode,
  AuthSubmissionStatus,
  AuthUsernameAvailability,
} from '../../application/dtos';

export interface AuthSnapshot {
  readonly mode: AuthScreenMode;
  readonly origin: AuthEntryOrigin;
  readonly identifier: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly isPasswordVisible: boolean;
  readonly isConfirmPasswordVisible: boolean;
  readonly status: AuthSubmissionStatus;
  readonly usernameAvailability: AuthUsernameAvailability;
  readonly fieldErrors: AuthFieldValidationErrors;
  readonly formErrorKey: string | null;
}

export const EMPTY_AUTH_FIELD_ERRORS: AuthFieldValidationErrors = {
  identifier: null,
  password: null,
  confirmPassword: null,
};

export function createInitialAuthSnapshot(
  mode: AuthScreenMode = 'LOGIN',
  origin: AuthEntryOrigin = 'HOME',
): AuthSnapshot {
  return {
    mode,
    origin,
    identifier: '',
    password: '',
    confirmPassword: '',
    isPasswordVisible: false,
    isConfirmPasswordVisible: false,
    status: 'IDLE',
    usernameAvailability: 'IDLE',
    fieldErrors: { ...EMPTY_AUTH_FIELD_ERRORS },
    formErrorKey: null,
  };
}

export class AuthStateHolder {
  private snapshot: AuthSnapshot;

  public constructor(initial: AuthSnapshot = createInitialAuthSnapshot()) {
    this.snapshot = {
      ...initial,
      fieldErrors: { ...initial.fieldErrors },
    };
  }

  public getSnapshot(): AuthSnapshot {
    return this.snapshot;
  }

  public update(patch: Partial<AuthSnapshot>): AuthSnapshot {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      fieldErrors: patch.fieldErrors
        ? { ...patch.fieldErrors }
        : this.snapshot.fieldErrors,
    };
    return this.snapshot;
  }

  public reset(mode: AuthScreenMode, origin: AuthEntryOrigin): AuthSnapshot {
    this.snapshot = createInitialAuthSnapshot(mode, origin);
    return this.snapshot;
  }
}

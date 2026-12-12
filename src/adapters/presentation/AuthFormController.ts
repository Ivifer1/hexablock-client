import type {
  IAuthFormController,
  IAuthGatewayPort,
  IAuthValidationPolicy,
} from '../../application/ports';
import type { AuthFieldName } from '../../application/dtos';
import type { IAuthPresenter } from './AuthPresenter';
import type { AuthStateHolder } from './AuthStateHolder';

export class AuthFormController implements IAuthFormController {
  private availabilityRequestId = 0;

  public constructor(
    private readonly state: AuthStateHolder,
    private readonly validationPolicy: IAuthValidationPolicy,
    private readonly presenter: IAuthPresenter,
    private readonly gateway?: IAuthGatewayPort,
  ) {}

  public setIdentifier(value: string): void {
    this.availabilityRequestId += 1;
    this.updateField('identifier', value);
  }

  public setPassword(value: string): void {
    this.updateField('password', value);
  }

  public setConfirmPassword(value: string): void {
    this.updateField('confirmPassword', value);
  }

  public validateField(field: AuthFieldName): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const fieldError = this.validationPolicy.validateField(current.mode, field, {
      identifier: current.identifier,
      password: current.password,
      confirmPassword: current.confirmPassword,
    });

    const next = this.state.update({
      fieldErrors: {
        ...current.fieldErrors,
        [field]: fieldError,
      },
      ...(field === 'identifier' && fieldError
        ? { usernameAvailability: 'IDLE' }
        : {}),
    });
    this.presenter.present(next);

    if (
      field === 'identifier' &&
      current.mode === 'REGISTER' &&
      !fieldError &&
      this.gateway?.checkUsernameAvailability
    ) {
      void this.checkIdentifierAvailability(current.identifier.trim());
    }
  }

  public togglePasswordVisibility(): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const next = this.state.update({
      isPasswordVisible: !current.isPasswordVisible,
    });
    this.presenter.present(next);
  }

  public toggleConfirmPasswordVisibility(): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const next = this.state.update({
      isConfirmPasswordVisible: !current.isConfirmPasswordVisible,
    });
    this.presenter.present(next);
  }

  private async checkIdentifierAvailability(username: string): Promise<void> {
    if (!this.gateway?.checkUsernameAvailability) return;
    const requestId = ++this.availabilityRequestId;

    this.presenter.present(
      this.state.update({ usernameAvailability: 'CHECKING' }),
    );

    try {
      const result = await this.gateway.checkUsernameAvailability(username);
      const latest = this.state.getSnapshot();
      if (
        requestId !== this.availabilityRequestId ||
        latest.mode !== 'REGISTER' ||
        latest.identifier.trim() !== username
      ) {
        return;
      }

      if (result === 'TAKEN') {
        this.presenter.present(
          this.state.update({
            usernameAvailability: 'TAKEN',
            fieldErrors: {
              ...latest.fieldErrors,
              identifier: 'register.error_username_taken',
            },
          }),
        );
        return;
      }

      this.presenter.present(
        this.state.update({
          usernameAvailability: result,
        }),
      );
    } catch {
      if (requestId !== this.availabilityRequestId) return;
      this.presenter.present(
        this.state.update({ usernameAvailability: 'UNKNOWN' }),
      );
    }
  }

  private updateField(field: AuthFieldName, value: string): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const nextFieldErrors = {
      ...current.fieldErrors,
      [field]: null as string | null,
    };

    if (current.mode === 'REGISTER') {
      if (field === 'confirmPassword') {
        nextFieldErrors.confirmPassword =
          value.length > 0 && value !== current.password
            ? 'register.error_mismatch'
            : null;
      } else if (field === 'password' && current.confirmPassword.length > 0) {
        nextFieldErrors.confirmPassword =
          current.confirmPassword !== value ? 'register.error_mismatch' : null;
      }
    }

    const next = this.state.update({
      [field]: value,
      ...(field === 'identifier' ? { usernameAvailability: 'IDLE' } : {}),
      fieldErrors: nextFieldErrors,
      formErrorKey: null,
    });
    this.presenter.present(next);
  }
}

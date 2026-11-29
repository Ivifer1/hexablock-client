import type {
  IAuthFormController,
  IAuthValidationPolicy,
} from '../../application/ports';
import type { AuthFieldName } from '../../application/value-objects';
import type { IAuthPresenter } from './AuthPresenter';
import type { AuthStateHolder } from './AuthStateHolder';

export class AuthFormController implements IAuthFormController {
  public constructor(
    private readonly state: AuthStateHolder,
    private readonly validationPolicy: IAuthValidationPolicy,
    private readonly presenter: IAuthPresenter,
  ) {}

  public setIdentifier(value: string): void {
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
    });
    this.presenter.present(next);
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

  private updateField(field: AuthFieldName, value: string): void {
    const current = this.state.getSnapshot();
    if (current.status === 'SUBMITTING') return;

    const next = this.state.update({
      [field]: value,
      fieldErrors: {
        ...current.fieldErrors,
        [field]: null,
      },
      formErrorKey: null,
    });
    this.presenter.present(next);
  }
}

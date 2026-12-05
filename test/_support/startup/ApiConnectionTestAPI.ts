import { CompositionRoot } from '../../../src/infrastructure/CompositionRoot';

export class ApiConnectionTestAPI {
  readonly requests: string[] = [];
  private apiBaseUrl: string | undefined;
  private root: CompositionRoot | undefined;

  givenApiOverride(value: string): this {
    this.apiBaseUrl = value;
    return this;
  }

  async whenSigningIn(): Promise<this> {
    this.root = new CompositionRoot([], undefined, undefined, {
      apiBaseUrl: this.apiBaseUrl,
      fetchFn: async (input) => {
        this.requests.push(input);
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Invalid credentials.' }),
        } as Response;
      },
    });
    this.root.initializeAuth('LOGIN', 'HOME');
    this.root.authFormController.setIdentifier('test_player');
    this.root.authFormController.setPassword('test-password');
    await this.root.authActionController.submit();
    return this;
  }

  get isAuthenticated(): boolean {
    return this.root?.sessionReader.getSnapshot().isAuthenticated ?? false;
  }
}

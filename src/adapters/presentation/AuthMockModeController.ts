import type { IAuthMockModeController } from '../../application/ports';

export class AuthMockModeController implements IAuthMockModeController {
  private enabled: boolean;
  private readonly listeners = new Set<(enabled: boolean) => void>();

  public constructor(initialEnabled = false) {
    this.enabled = initialEnabled;
  }

  public isMockEnabled(): boolean {
    return this.enabled;
  }

  public toggleMock(): boolean {
    this.enabled = !this.enabled;
    for (const listener of this.listeners) {
      listener(this.enabled);
    }
    return this.enabled;
  }

  public subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

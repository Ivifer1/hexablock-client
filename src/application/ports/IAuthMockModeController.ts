export interface IAuthMockModeController {
  isMockEnabled(): boolean;
  toggleMock(): boolean;
  subscribe(listener: (enabled: boolean) => void): () => void;
}

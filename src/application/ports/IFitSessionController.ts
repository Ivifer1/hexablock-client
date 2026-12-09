export interface IFitSessionController {
  startLevel(levelNumber: number): void;
  togglePause(): void;
  restartLevel(): void;
  nextLevel(): void;
  exitToHome(): void;
}

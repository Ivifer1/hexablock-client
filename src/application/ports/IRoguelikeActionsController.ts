export interface IRoguelikeActionsController {
  recallAll(): void;
  discardSelected(): void;
  activatePowerUp(powerUpId: string): void;
  cancelPowerUp(): void;
}

export interface IGamePieceActionsController {
  rotateTrayPiece(trayIndex: number): void;
  previewPlacement(trayIndex: number, q: number, r: number): void;
  clearPreview(): void;
  placePieceAt(trayIndex: number, q: number, r: number): Promise<void>;
}

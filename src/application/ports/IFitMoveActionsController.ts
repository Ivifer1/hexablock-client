export interface IFitMoveActionsController {
  selectPiece(pieceId: string | null): void;
  rotatePiece(pieceId: string, steps?: number): Promise<boolean>;
  previewPlacement(pieceId: string, anchorQ: number, anchorR: number): void;
  clearPreview(): void;
  placePiece(pieceId: string, anchorQ: number, anchorR: number): Promise<boolean>;
  removePlacedPiece(pieceId: string): Promise<boolean>;
}

export interface ISortMoveActionsController {
  previewCell(q: number, r: number): void;
  clearPreview(): void;
  placeAt(q: number, r: number): Promise<boolean>;
  undo(): Promise<boolean>;
}

export interface IFitHistoryController {
  undo(): Promise<boolean>;
  redo(): Promise<boolean>;
}

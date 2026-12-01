import type { IGameModeCatalog } from '../../application/ports';
import type { ILevelSelectionOutputPort } from '../../application/ports/output';
import type {
  LevelSelectionAction,
  LevelSelectionViewDTO,
} from '../../application/value-objects';
import type { LevelSelectionSnapshot } from './LevelSelectionStateHolder';

export interface ILevelSelectionPresenter {
  present(snapshot: LevelSelectionSnapshot): void;
}

export class LevelSelectionPresenter implements ILevelSelectionPresenter {
  public constructor(
    private readonly output: ILevelSelectionOutputPort,
    private readonly catalog: IGameModeCatalog,
  ) {}

  public present(snapshot: LevelSelectionSnapshot): void {
    const descriptor = this.catalog.findById(snapshot.gameId);
    const hasLevels = snapshot.state === 'NORMAL';
    const completedCount = hasLevels
      ? snapshot.levels.filter((item) => item.status === 'COMPLETED').length
      : null;
    const totalCount = hasLevels ? snapshot.levels.length : null;
    const availableActions: readonly LevelSelectionAction[] =
      snapshot.state === 'ERROR' ? ['RETRY'] : [];

    const view: LevelSelectionViewDTO = {
      state: snapshot.state,
      gameId: snapshot.gameId,
      title: { key: descriptor ? descriptor.nameKey : 'common.levels' },
      subtitle: { key: 'common.levels' },
      backLabel: { key: 'common.back' },
      accentColor: descriptor?.accentColor,
      showsStars: descriptor?.showsStars ?? false,
      completedCount,
      totalCount,
      levels: snapshot.levels,
      isOffline: snapshot.isOffline,
      lockedHint:
        snapshot.lockedHintLevel !== null
          ? { key: 'levels.locked_hint', parameters: { n: snapshot.lockedHintLevel } }
          : null,
      availableActions,
    };

    this.output.presentLevelSelection(view);
  }
}

import type { IGameModeCatalog } from '../../application/ports';
import type { IPauseOutputPort } from '../../application/ports/output';
import type {
  PauseConfirmationDTO,
  PauseConfirmationKind,
  PauseViewDTO,
} from '../../application/value-objects';
import type { PauseSnapshot } from './PauseStateHolder';

export interface IPausePresenter {
  present(snapshot: PauseSnapshot): void;
}

const CONFIRMATION_COPY_BY_KIND: Readonly<
  Record<PauseConfirmationKind, Omit<PauseConfirmationDTO, 'kind'>>
> = {
  RESTART: {
    title: { key: 'pause.restart' },
    message: { key: 'pause.restart_confirm' },
    cancelLabel: { key: 'common.cancel' },
    confirmLabel: { key: 'common.confirm' },
  },
  EXIT: {
    title: { key: 'pause.exit' },
    message: { key: 'pause.exit_confirm' },
    cancelLabel: { key: 'common.cancel' },
    confirmLabel: { key: 'common.confirm' },
  },
};

export class PausePresenter implements IPausePresenter {
  public constructor(
    private readonly output: IPauseOutputPort,
    private readonly catalog: IGameModeCatalog,
  ) {}

  public present(snapshot: PauseSnapshot): void {
    const descriptor = this.catalog.findById(snapshot.gameId);
    const confirmation: PauseConfirmationDTO | null = snapshot.pendingConfirmation
      ? {
          kind: snapshot.pendingConfirmation,
          ...CONFIRMATION_COPY_BY_KIND[snapshot.pendingConfirmation],
        }
      : null;

    const view: PauseViewDTO = {
      isOpen: snapshot.isOpen,
      gameId: snapshot.gameId,
      title: { key: 'pause.title' },
      modeName: descriptor ? { key: descriptor.nameKey } : { key: snapshot.gameId },
      levelLabel:
        snapshot.levelNumber !== null
          ? { key: 'common.level_n', parameters: { n: snapshot.levelNumber } }
          : null,
      accentColor: descriptor?.accentColor,
      canOpenSettings: snapshot.canOpenSettings,
      confirmation,
    };

    this.output.presentPause(view);
  }
}

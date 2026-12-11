import type { IGameModeCatalog } from '../../application/ports';
import type { IPauseOutputPort } from '../../application/ports/output';
import type {
  PauseConfirmationDTO,
  PauseConfirmationKind,
  PauseViewDTO,
} from '../../application/dtos';
import type { PauseSnapshot } from './PauseStateHolder';

export interface IPausePresenter {
  present(snapshot: PauseSnapshot): void;
}

const EXIT_CONFIRM_MESSAGE_BY_ENTRY_KIND: Readonly<Record<string, string>> = {
  LEVELS: 'pause.exit_confirm',
  DIRECT: 'pause.exit_save_confirm',
  ROGUELIKE: 'pause.exit_save_confirm',
};

const CONFIRMATION_COPY_BUILDERS: Readonly<
  Record<
    PauseConfirmationKind,
    (entryKind?: string) => Omit<PauseConfirmationDTO, 'kind'>
  >
> = {
  RESTART: () => ({
    title: { key: 'pause.restart' },
    message: { key: 'pause.restart_confirm' },
    cancelLabel: { key: 'pause.keep_playing' },
    confirmLabel: { key: 'pause.restart' },
  }),
  EXIT: (entryKind) => ({
    title: { key: 'pause.exit' },
    message: {
      key:
        (entryKind && EXIT_CONFIRM_MESSAGE_BY_ENTRY_KIND[entryKind]) ||
        'pause.exit_confirm',
    },
    cancelLabel: { key: 'pause.keep_playing' },
    confirmLabel: { key: 'pause.exit_action' },
  }),
  EXIT_TO_LEVELS: () => ({
    title: { key: 'pause.exit_levels' },
    message: { key: 'pause.exit_levels_confirm' },
    cancelLabel: { key: 'pause.keep_playing' },
    confirmLabel: { key: 'pause.exit_levels_action' },
  }),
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
          ...CONFIRMATION_COPY_BUILDERS[snapshot.pendingConfirmation](
            descriptor?.entryKind,
          ),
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

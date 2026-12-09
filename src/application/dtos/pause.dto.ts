import type { GameId } from './game-hud.dto';
import type { I18nKeyDTO } from './i18n-key.dto';

export type PauseConfirmationKind = 'RESTART' | 'EXIT' | 'EXIT_TO_LEVELS';

export interface PauseConfirmationDTO {
  readonly kind: PauseConfirmationKind;
  readonly title: I18nKeyDTO;
  readonly message: I18nKeyDTO;
  readonly cancelLabel: I18nKeyDTO;
  readonly confirmLabel: I18nKeyDTO;
}

export interface PauseViewDTO {
  readonly isOpen: boolean;
  readonly gameId: GameId;
  readonly title: I18nKeyDTO;
  readonly modeName: I18nKeyDTO;
  readonly levelLabel: I18nKeyDTO | null;
  readonly accentColor?: string;
  readonly canOpenSettings: boolean;
  readonly confirmation: PauseConfirmationDTO | null;
}

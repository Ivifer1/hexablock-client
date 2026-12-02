import type { I18nKeyDTO } from './i18n-key.dto';

export type GameControlAction = string;

export interface GameControlDTO {
  readonly action: GameControlAction;
  readonly enabled: boolean;
  readonly directionIndex?: number | null;
  readonly payload?: Readonly<Record<string, unknown>>;
  readonly label: I18nKeyDTO;
}

export interface GameControlsDTO {
  readonly controls: readonly GameControlDTO[];
}

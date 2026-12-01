import type { I18nKeyDTO } from './i18n-key.dto';
import type { ScreenLoadState } from './screen-load-state';
import type { GameId, LevelNumber } from './game-hud.dto';

export type LevelStatus = string;

export interface LevelSelectionItemDTO {
  readonly levelNumber: LevelNumber;
  readonly status: LevelStatus;
  readonly stars: number;
  readonly bestScore: number | null;
}

export type LevelSelectionAction = string;

export interface LevelSelectionViewDTO {
  readonly state: ScreenLoadState;
  readonly gameId: GameId;
  readonly title: I18nKeyDTO;
  readonly subtitle?: I18nKeyDTO;
  readonly backLabel?: I18nKeyDTO;
  readonly accentColor?: string;
  readonly showsStars: boolean;
  readonly maxStars?: number;
  readonly completedCount: number | null;
  readonly totalCount: number | null;
  readonly levels: readonly LevelSelectionItemDTO[];
  readonly isOffline: boolean;
  readonly lockedHint?: I18nKeyDTO | null;
  readonly availableActions: readonly LevelSelectionAction[];
}

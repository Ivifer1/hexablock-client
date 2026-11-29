import type { GameId, LevelNumber } from './game-hud.dto';
import type { I18nKeyDTO } from './i18n-key.dto';
import type { OutcomeStatDTO } from './victory.dto';

export type DefeatReason = string;

export type DefeatAction = 'RETRY' | 'GO_TO_LEVELS' | 'GO_HOME';

export type DefeatTone = 'NEUTRAL' | 'DEFEAT';

export interface DefeatViewDTO {
  readonly gameId: GameId;
  readonly modeName?: I18nKeyDTO;
  readonly levelNumber?: LevelNumber | null;
  readonly title: I18nKeyDTO;
  readonly reasonLabel: I18nKeyDTO;
  readonly score: number;
  readonly scoreUnit?: I18nKeyDTO;
  readonly reason: DefeatReason;
  readonly completedGoals: number | null;
  readonly totalGoals: number | null;
  readonly remainingGoalsLabel?: I18nKeyDTO | null;
  readonly bestScore: number | null;
  readonly isNewBest: boolean;
  readonly secondaryStats?: readonly OutcomeStatDTO[];
  readonly tipMessage?: I18nKeyDTO | null;
  readonly showsGridSummary?: boolean;
  readonly tone?: DefeatTone;
  readonly accentColor?: string;
  readonly availableActions: readonly DefeatAction[];
}

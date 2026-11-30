import type { GameId, LevelNumber } from './game-hud.dto';
import type { I18nKeyDTO } from './i18n-key.dto';

export type OutcomeStatIconKey = string;

export type OutcomeStatFormatKey = string;

export interface OutcomeStatDTO {
  readonly key: string;
  readonly icon: OutcomeStatIconKey;
  readonly label: I18nKeyDTO;
  readonly value: number | string;
  readonly sublabel?: I18nKeyDTO;
  readonly sublabelAccent?: boolean;
  readonly format?: OutcomeStatFormatKey;
}

export type VictoryResultSummary =
  | {
      readonly kind: 'LEVEL_STARS';
      readonly stars: number;
      readonly maxStars?: number;
      readonly moves: number;
      readonly elapsedSeconds: number;
    }
  | {
      readonly kind: 'OBJECTIVES';
      readonly goalsCompleted: number;
      readonly goalsTotal: number;
      readonly score: number;
    }
  | {
      readonly kind: 'TARGET_VALUE';
      readonly targetTileValue: number;
      readonly score: number;
    }
  | {
      readonly kind: 'SCORE_ONLY';
      readonly score: number;
    }
  | {
      readonly kind: 'CUSTOM';
      readonly metrics: readonly VictoryMetricDTO[];
    }
  | {
      readonly kind: string;
      readonly metrics?: readonly VictoryMetricDTO[];
      readonly data?: Readonly<Record<string, unknown>>;
    };

export interface VictoryMetricDTO {
  readonly key: string;
  readonly label: I18nKeyDTO;
  readonly value: number;
}

export type VictoryAction = string;

export interface VictoryViewDTO {
  readonly gameId: GameId;
  readonly modeName?: I18nKeyDTO;
  readonly levelNumber?: LevelNumber | null;
  readonly title: I18nKeyDTO;
  readonly score: number;
  readonly scoreUnit?: I18nKeyDTO;
  readonly result: VictoryResultSummary;
  readonly bestScore?: number | null;
  readonly isNewBest: boolean;
  readonly newBestDelta?: number | null;
  readonly secondaryStats?: readonly OutcomeStatDTO[];
  readonly hasNextLevel: boolean;
  readonly showsAllDoneNotice?: boolean;
  readonly canKeepPlaying: boolean;
  readonly accentColor?: string;
  readonly availableActions: readonly VictoryAction[];
}

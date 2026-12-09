import type { GameId } from './game-hud.dto';

export type LeaderboardStatus =
  | 'IDLE'
  | 'LOADING'
  | 'READY'
  | 'UNAUTHENTICATED'
  | 'UNAVAILABLE'
  | 'ERROR';

export type LeaderboardRankingKind = 'GAME' | 'LEVEL';

export interface LeaderboardEntryDTO {
  readonly rank: number;
  readonly username: string;
  readonly score: number;
  readonly achievedAtIso: string;
}

export interface LeaderboardModeOptionDTO {
  readonly gameId: GameId;
  readonly nameKey: string;
  readonly shortNameKey: string;
  readonly iconKey: string;
  readonly accentColor: string;
  readonly rankingKind: LeaderboardRankingKind;
}

export interface LeaderboardLevelOptionDTO {
  readonly levelNumber: number;
}

export interface LeaderboardViewDTO {
  readonly status: LeaderboardStatus;
  readonly modes: readonly LeaderboardModeOptionDTO[];
  readonly selectedGameId: GameId | null;
  readonly levels: readonly LeaderboardLevelOptionDTO[];
  readonly selectedLevelNumber: number | null;
  readonly entries: readonly LeaderboardEntryDTO[];
  readonly currentUsername: string | null;
  readonly errorKey: string | null;
}

export interface ScoreSubmissionResultDTO {
  readonly gameId: GameId;
  readonly score: number;
  readonly personalBest: boolean;
}

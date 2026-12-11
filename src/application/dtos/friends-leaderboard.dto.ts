import type { GameId } from './game-hud.dto';

export type LeaderboardAudience = 'friends' | 'global';

export interface LeaderboardEntryDTO {
  readonly rank: number;
  readonly username: string;
  readonly score: number;
  readonly achievedAt: string;
}

export interface LeaderboardViewDTO {
  readonly gameId: GameId;
  readonly remoteGameId: string;
  readonly levelId?: string;
  readonly audience: LeaderboardAudience;
  readonly entries: readonly LeaderboardEntryDTO[];
}

export interface LeaderboardQueryInput {
  readonly gameId: GameId;
  readonly levelId?: string;
  readonly audience: LeaderboardAudience;
  readonly limit?: number;
}

export interface ScoreSubmissionInput {
  readonly gameId: GameId;
  readonly score: number;
  readonly levelId?: string;
}

export type FriendStatusDTO = 'pending' | 'accepted';

export interface FriendSummaryDTO {
  readonly friendshipId: string;
  readonly username: string;
  readonly status: FriendStatusDTO;
  readonly createdAt: string;
  readonly acceptedAt: string | null;
}

export interface FriendsOverviewDTO {
  readonly friends: readonly FriendSummaryDTO[];
  readonly incomingRequests: readonly FriendSummaryDTO[];
  readonly outgoingRequests: readonly FriendSummaryDTO[];
}

export type FriendActionErrorCode =
  | 'INVALID_USERNAME'
  | 'USER_NOT_FOUND'
  | 'SELF_INVITE'
  | 'ALREADY_EXISTS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'UNAUTHENTICATED'
  | 'NETWORK_ERROR';

export type FriendActionResult<T = void> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly code: FriendActionErrorCode; readonly message: string };

import type { HexaSortLevelConfig } from '../../../domain/variants/hexa-sort';
import type { SortCellViewDTO, SortStackViewDTO } from '../sort-gameplay.dto';

export interface Submission {
  readonly sequence: number;
  readonly score: number;
  readonly finished: boolean;
}

export interface Participant extends Submission {
  readonly userId: string;
  readonly ready: boolean;
  readonly abandoned: boolean;
}

export interface Challenge {
  readonly id: string;
  readonly level: HexaSortLevelConfig;
}

export interface OnlineMatch extends Challenge {
  readonly revision: number;
  readonly serverNow: number;
  readonly startsAt: number | null;
  readonly deadlineAt: number | null;
  readonly status: 'waiting' | 'countdown' | 'playing' | 'finished';
  readonly players: readonly Participant[];
  readonly winnerId: string | null;
}

export type OnlineMove = 'undo' | { readonly q: number; readonly r: number };

export interface Replay {
  readonly challenge: string;
  readonly moves: readonly OnlineMove[];
}

export interface OnlineBoard {
  readonly cells: readonly SortCellViewDTO[];
  readonly nextStack: SortStackViewDTO;
  readonly moveCount: number;
  readonly canUndo: boolean;
}

export interface OnlineView {
  readonly levels: readonly { id: string; order: number }[];
  readonly matches: readonly { id: string; invitation: boolean; order: number }[];
  readonly matchId?: string;
  readonly lastId?: string;
  readonly board?: OnlineBoard;
  readonly ready?: boolean;
  readonly waiting?: boolean;
  readonly countingDown?: boolean;
  readonly seconds?: number;
  readonly score?: number;
  readonly opponentScore?: number;
  readonly finished?: boolean;
  readonly opponentFinished?: boolean;
  readonly result?: 'win' | 'loss' | 'draw' | null;
  readonly canPlay: boolean;
  readonly busy: boolean;
  readonly problem?: 'network' | 'restore' | 'session';
}

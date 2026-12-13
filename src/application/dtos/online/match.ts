import type { HexaSortLevelConfig } from '../../../domain/variants/hexa-sort';
import type {
  SortCellViewDTO,
  SortClearAnimationDTO,
  SortPlacementAnimationDTO,
  SortStackViewDTO,
  SortTransferAnimationDTO,
} from '../sort-gameplay.dto';

export interface OnlineBoardSnapshotCell {
  readonly key: string;
  readonly tokens: readonly string[];
}

export interface OnlineBoardSnapshot {
  readonly cells: readonly OnlineBoardSnapshotCell[];
}

export interface Submission {
  readonly sequence: number;
  readonly score: number;
  readonly finished: boolean;
  readonly board?: OnlineBoardSnapshot | null;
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

export interface OnlineLevelOption {
  readonly id: string;
  readonly order: number;
  readonly name?: Readonly<{ es: string; en: string }>;
  readonly boardCells?: readonly { readonly q: number; readonly r: number }[];
  readonly colors?: readonly string[];
}

export interface OnlineBoard {
  readonly cells: readonly SortCellViewDTO[];
  readonly nextStack: SortStackViewDTO;
  readonly moveCount: number;
  readonly canUndo: boolean;
  readonly isAnimating?: boolean;
  readonly activePlacement?: SortPlacementAnimationDTO | null;
  readonly activeTransfer?: SortTransferAnimationDTO | null;
  readonly activeClear?: SortClearAnimationDTO | null;
  readonly lastPointsEarned?: number | null;
  readonly lastStacksCleared?: number;
  readonly lastCascadeDepth?: number;
}

export interface OnlineView {
  readonly levels: readonly OnlineLevelOption[];
  readonly matches: readonly {
    id: string;
    invitation: boolean;
    order: number;
    opponentUserId?: string;
  }[];
  readonly matchId?: string;
  readonly lastId?: string;
  readonly levelNumber?: number;
  readonly board?: OnlineBoard;
  readonly opponentBoard?: readonly SortCellViewDTO[];
  readonly opponentUserId?: string;
  readonly ready?: boolean;
  readonly opponentReady?: boolean;
  readonly waiting?: boolean;
  readonly countingDown?: boolean;
  readonly seconds?: number;
  readonly score?: number;
  readonly opponentScore?: number;
  readonly finished?: boolean;
  readonly opponentFinished?: boolean;
  readonly abandoned?: boolean;
  readonly opponentAbandoned?: boolean;
  readonly result?: 'win' | 'loss' | 'draw' | null;
  readonly canPlay: boolean;
  readonly busy: boolean;
  readonly problem?: 'network' | 'restore' | 'session';
}

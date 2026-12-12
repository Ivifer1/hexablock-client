import type { OnlineMatch, OnlineMove, OnlineView, Replay, Submission } from '../../dtos/online/match';

export interface IOnlineMatchGateway {
  userId(): Promise<string>;
  levels(): Promise<OnlineView['levels']>;
  list(): Promise<readonly OnlineMatch[]>;
  read(id: string): Promise<OnlineMatch>;
  create(matchId: string, friendshipId: string, levelId: string): Promise<OnlineMatch>;
  update(id: string, action: 'ready' | 'abandon' | Submission): Promise<OnlineMatch>;
}

export interface IOnlineCheckpoint {
  last(user: string): Promise<string | undefined>;
  remember(user: string, id: string): Promise<void>;
  read(user: string, id: string): Promise<Replay | null>;
  write(user: string, id: string, replay: Replay): Promise<void>;
  forget(user: string, id: string): Promise<void>;
}

export interface IOnlineLobby {
  refresh(): Promise<void>;
  open(id: string): Promise<void>;
  invite(friendship: string, level: string): Promise<void>;
  close(): void;
  view(): OnlineView;
  subscribe?(listener: () => void): () => void;
}

export interface IOnlineMatchController extends IOnlineLobby {
  ready(): Promise<void>;
  play(move: OnlineMove): Promise<void>;
  abandon(): Promise<void>;
}

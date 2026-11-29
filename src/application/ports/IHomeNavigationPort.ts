import type { GameId } from '../value-objects';

export type HomeDestination =
  | 'DIRECT'
  | 'LEVELS'
  | 'SETTINGS'
  | 'LOGIN'
  | 'RANKING';

export interface IHomeNavigationPort {
  navigate(destination: HomeDestination, modeId?: GameId): void;
}

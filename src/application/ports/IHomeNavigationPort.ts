import type { GameId } from '../value-objects';

export type HomeDestination = string;

export interface IHomeNavigationPort {
  navigate(destination: HomeDestination, modeId?: GameId): void;
}

import type { GameId } from '../dtos';

export type HomeDestination = string;

export interface IHomeNavigationPort {
  navigate(destination: HomeDestination, modeId?: GameId): void;
}

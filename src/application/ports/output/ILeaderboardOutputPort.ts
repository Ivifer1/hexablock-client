import type { LeaderboardViewDTO } from '../../dtos';

export interface ILeaderboardOutputPort {
  render(view: LeaderboardViewDTO): void;
}

export class MatchMother {
  static singleCell() {
    const match = MatchMother.live();
    match.level.board.cells = [[0, 0]];
    return match;
  }

  static live() {
    const player = { ready: true, score: 0, sequence: 0, finished: false, abandoned: false };
    return {
      id: '89d421b9-bb89-4081-9e34-93af31902ab7',
      revision: 2, status: 'playing', seed: 13, winnerId: null as string | null,
      serverNow: '2026-12-11T12:00:00Z', startsAt: '2026-12-11T12:00:00Z',
      deadlineAt: '2026-12-11T12:03:00Z',
      level: {
        id: 'sort-1', gameId: 'hexa-sort', order: 1,
        board: { topology: 'hex-axial', cells: [[0, 0], [1, 0], [0, 1]] },
        sort: {
          seed: 17, goal: { clearedStacks: 1 }, colors: ['tone-1', 'tone-2'],
          stackHeight: { min: 5, max: 5 },
        },
      },
      players: [{ userId: 'ana', ...player }, { userId: 'luis', ...player }],
    };
  }
}

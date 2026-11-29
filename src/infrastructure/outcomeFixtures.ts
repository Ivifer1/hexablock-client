import type { DefeatViewDTO, VictoryViewDTO } from '../application/value-objects';

export interface OutcomeFixturesBundle {
  readonly victoryByGame: Readonly<Record<string, VictoryViewDTO>>;
  readonly defeatByGame: Readonly<Record<string, DefeatViewDTO>>;
}

/**
 * Sample fixtures matching docs/specs/screens/06-victoria.md,
 * docs/specs/screens/07-derrota.md, and the Stitch visual mockups (06a, 06b, 07a, 07b)
 * until the generic game engine and backend persistence are connected.
 *
 * - Hexa Lines has no victory screen (only defeat/game-over).
 * - Hexa Fit has no defeat screen (only victory).
 * - Hexa Sort and Hexa Merge have both victory and defeat screens.
 */
export const DEFAULT_OUTCOME_FIXTURES: OutcomeFixturesBundle = {
  victoryByGame: {
    fit: {
      gameId: 'fit',
      levelNumber: 4,
      title: { key: 'victory.title_level' },
      score: 1450,
      result: {
        kind: 'LEVEL_STARS',
        stars: 3,
        moves: 18,
        elapsedSeconds: 92,
      },
      isNewBest: true,
      newBestDelta: 250,
      secondaryStats: [
        {
          key: 'moves',
          icon: 'MOVES',
          label: { key: 'common.moves' },
          value: 18,
          sublabel: { key: 'victory.moves_target', parameters: { value: 20 } },
          sublabelAccent: true,
          format: 'NUMBER',
        },
        {
          key: 'time',
          icon: 'TIME',
          label: { key: 'common.time' },
          value: 92,
          sublabel: { key: 'victory.optimal_pace' },
          format: 'DURATION_SECONDS',
        },
      ],
      hasNextLevel: true,
      canKeepPlaying: false,
      availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_HOME'],
    },
    sort: {
      gameId: 'sort',
      levelNumber: 4,
      title: { key: 'victory.title_level' },
      score: 840,
      result: {
        kind: 'OBJECTIVES',
        goalsCompleted: 5,
        goalsTotal: 5,
        score: 840,
      },
      isNewBest: false,
      hasNextLevel: true,
      canKeepPlaying: false,
      availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_HOME'],
    },
    merge: {
      gameId: 'merge',
      title: { key: 'victory.title_merge' },
      score: 31420,
      bestScore: 31420,
      result: {
        kind: 'TARGET_VALUE',
        targetTileValue: 2048,
        score: 31420,
      },
      isNewBest: true,
      secondaryStats: [
        {
          key: 'merges',
          icon: 'CLUSTER',
          label: { key: 'victory.merges' },
          value: 142,
          format: 'NUMBER',
        },
        {
          key: 'time',
          icon: 'TIME',
          label: { key: 'common.time' },
          value: 760,
          format: 'DURATION_SHORT',
        },
      ],
      hasNextLevel: false,
      canKeepPlaying: true,
      availableActions: ['NEW_GAME', 'KEEP_PLAYING', 'GO_HOME'],
    },
  },
  defeatByGame: {
    lines: {
      gameId: 'lines',
      title: { key: 'defeat.title_lines' },
      reasonLabel: { key: 'defeat.reason_lines' },
      score: 980,
      reason: 'NO_PIECE_FITS',
      completedGoals: null,
      totalGoals: null,
      bestScore: 1240,
      isNewBest: false,
      secondaryStats: [
        {
          key: 'lines',
          icon: 'GRID',
          label: { key: 'defeat.lines_cleared' },
          value: 6,
          format: 'NUMBER',
        },
        {
          key: 'time',
          icon: 'TIME',
          label: { key: 'common.time' },
          value: 252,
          format: 'DURATION_SHORT',
        },
      ],
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    },
    sort: {
      gameId: 'sort',
      levelNumber: 3,
      title: { key: 'defeat.title_sort' },
      reasonLabel: { key: 'defeat.reason_sort' },
      score: 410,
      reason: 'BOARD_FULL',
      completedGoals: 3,
      totalGoals: 5,
      bestScore: 520,
      isNewBest: false,
      tone: 'DEFEAT',
      availableActions: ['RETRY', 'GO_TO_LEVELS', 'GO_HOME'],
    },
    merge: {
      gameId: 'merge',
      title: { key: 'defeat.title_merge' },
      reasonLabel: { key: 'defeat.reason_merge' },
      score: 12600,
      reason: 'NO_MOVES_LEFT',
      completedGoals: null,
      totalGoals: null,
      bestScore: 12600,
      isNewBest: true,
      tone: 'DEFEAT',
      availableActions: ['RETRY', 'GO_HOME'],
    },
  },
};

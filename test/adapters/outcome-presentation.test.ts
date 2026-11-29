/**
 * @jest-environment node
 */
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import {
  DefaultOutcomeFixtureProvider,
  DefeatController,
  DefeatPresenter,
  LevelStarsMetricsPolicy,
  ObjectivesProgressMetricsPolicy,
  OutcomeMetricsPolicyRegistry,
  ScoreGapMetricsPolicy,
  VictoryController,
  VictoryPresenter,
} from '../../src/adapters/presentation';
import { DefeatOutputStore, VictoryOutputStore } from '../../src/adapters/state';
import type { GameModeDescriptor } from '../../src/application/modes';
import type {
  IDefeatNavigationPort,
  IOutcomeMetricsPolicy,
  IVictoryNavigationPort,
} from '../../src/application/ports';
import type { DefeatViewDTO, VictoryViewDTO } from '../../src/application/value-objects';

const sampleModes: readonly GameModeDescriptor[] = [
  {
    id: 'fit',
    nameKey: 'game.fit.name',
    descriptionKey: 'game.fit.desc',
    entryKind: 'LEVELS',
    progressDescriptor: 'levels',
    totalLevels: 15,
    showsStars: true,
    previewKey: 'fit',
    iconKey: 'fit',
    accentColor: '#D97706',
    hudComponents: ['moves', 'time'],
    controls: ['pause'],
  },
  {
    id: 'lines',
    nameKey: 'game.lines.name',
    descriptionKey: 'game.lines.desc',
    entryKind: 'DIRECT',
    progressDescriptor: 'best',
    previewKey: 'lines',
    iconKey: 'lines',
    accentColor: '#0891B2',
    hudComponents: ['score'],
    controls: ['pause'],
  },
];

describe('Outcome presentation and controllers (06 · Victoria & 07 · Derrota)', () => {
  function createVictoryHarness() {
    const events: string[] = [];
    const navigation: IVictoryNavigationPort = {
      nextLevel: (gameId) => events.push(`nextLevel:${gameId}`),
      replayLevel: (gameId) => events.push(`replayLevel:${gameId}`),
      newGame: (gameId) => events.push(`newGame:${gameId}`),
      keepPlaying: (gameId) => events.push(`keepPlaying:${gameId}`),
      goToLevels: (gameId) => events.push(`goToLevels:${gameId}`),
      goHome: () => events.push('goHome'),
    };
    const registry = new GameModeRegistry(sampleModes);
    const output = new VictoryOutputStore();
    const presenter = new VictoryPresenter(output, registry);
    const controller = new VictoryController(() => output.current, navigation);
    return { output, presenter, controller, events };
  }

  function createDefeatHarness() {
    const events: string[] = [];
    const navigation: IDefeatNavigationPort = {
      retry: (gameId) => events.push(`retry:${gameId}`),
      goToLevels: (gameId) => events.push(`goToLevels:${gameId}`),
      goHome: () => events.push('goHome'),
    };
    const registry = new GameModeRegistry(sampleModes);
    const output = new DefeatOutputStore();
    const presenter = new DefeatPresenter(output, registry);
    const controller = new DefeatController(() => output.current, navigation);
    return { output, presenter, controller, events };
  }

  it('should_enrich_accent_and_filter_unavailable_victory_actions_when_last_level_is_presented', () => {
    // Given (Arrange)
    const { output, presenter } = createVictoryHarness();
    const dto: VictoryViewDTO = {
      gameId: 'fit',
      title: { key: 'victory.title_level' },
      score: 900,
      result: { kind: 'LEVEL_STARS', stars: 3, moves: 18, elapsedSeconds: 92 },
      isNewBest: false,
      hasNextLevel: false,
      canKeepPlaying: false,
      availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'KEEP_PLAYING', 'GO_TO_LEVELS', 'GO_HOME'],
    };

    // When (Act)
    presenter.present(dto);

    // Then (Assert)
    expect(output.current?.accentColor).toBe('#D97706');
    expect(output.current?.showsAllDoneNotice).toBe(true);
    expect(output.current?.availableActions).toEqual([
      'REPLAY_LEVEL',
      'GO_TO_LEVELS',
      'GO_HOME',
    ]);
  });

  it('should_route_allowed_victory_actions_and_ignore_disallowed_ones', () => {
    // Given (Arrange)
    const { presenter, controller, events } = createVictoryHarness();
    presenter.present({
      gameId: 'fit',
      title: { key: 'victory.title_level' },
      score: 1200,
      result: { kind: 'LEVEL_STARS', stars: 3, moves: 18, elapsedSeconds: 92 },
      isNewBest: false,
      hasNextLevel: true,
      canKeepPlaying: false,
      availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_TO_LEVELS', 'GO_HOME'],
    });

    // When (Act)
    controller.executeAction('NEXT_LEVEL');
    controller.executeAction('NEW_GAME');
    controller.goBack();

    // Then (Assert)
    expect(events).toEqual(['nextLevel:fit', 'goToLevels:fit']);
  });

  it('should_navigate_home_on_victory_back_when_levels_action_is_absent', () => {
    // Given (Arrange)
    const { presenter, controller, events } = createVictoryHarness();
    presenter.present({
      gameId: 'merge',
      title: { key: 'victory.title_merge' },
      score: 31420,
      result: { kind: 'TARGET_VALUE', targetTileValue: 2048, score: 31420 },
      isNewBest: true,
      hasNextLevel: false,
      canKeepPlaying: true,
      availableActions: ['NEW_GAME', 'KEEP_PLAYING', 'GO_HOME'],
    });

    // When (Act)
    controller.executeAction('KEEP_PLAYING');
    controller.goBack();

    // Then (Assert)
    expect(events).toEqual(['keepPlaying:merge', 'goHome']);
  });

  it('should_enrich_defeat_accent_and_preserve_neutral_tone_when_presented', () => {
    // Given (Arrange)
    const { output, presenter } = createDefeatHarness();
    const dto: DefeatViewDTO = {
      gameId: 'lines',
      title: { key: 'defeat.title_lines' },
      reasonLabel: { key: 'defeat.reason_lines' },
      score: 980,
      reason: 'NO_PIECE_FITS',
      completedGoals: null,
      totalGoals: null,
      bestScore: 1240,
      isNewBest: false,
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    };

    // When (Act)
    presenter.present(dto);

    // Then (Assert)
    expect(output.current?.accentColor).toBe('#0891B2');
    expect(output.current?.tone).toBe('NEUTRAL');
  });

  it('should_route_defeat_actions_and_back_to_levels_or_home_according_to_available_actions', () => {
    // Given (Arrange)
    const { presenter, controller, events } = createDefeatHarness();
    presenter.present({
      gameId: 'sort',
      title: { key: 'defeat.title_sort' },
      reasonLabel: { key: 'defeat.reason_sort' },
      score: 410,
      reason: 'BOARD_FULL',
      completedGoals: 3,
      totalGoals: 5,
      bestScore: null,
      isNewBest: false,
      availableActions: ['RETRY', 'GO_TO_LEVELS', 'GO_HOME'],
    });

    // When (Act)
    controller.executeAction('RETRY');
    controller.goBack();

    // Then (Assert)
    expect(events).toEqual(['retry:sort', 'goToLevels:sort']);
  });

  it('should_return_null_from_fixture_provider_when_game_has_no_outcome_sample', () => {
    // Given (Arrange)
    const provider = new DefaultOutcomeFixtureProvider({
      victoryByGame: {},
      defeatByGame: {},
    });

    // When (Act)
    const victory = provider.getVictorySample('lines');
    const defeat = provider.getDefeatSample('fit');

    // Then (Assert)
    expect(victory).toBeNull();
    expect(defeat).toBeNull();
  });

  it('should_compute_metrics_via_registered_strategies_and_support_custom_mode_policy_without_modifying_presenters', () => {
    // Given (Arrange)
    const customAccuracyPolicy: IOutcomeMetricsPolicy = {
      evaluateVictory: () => ({
        secondaryStats: [
          {
            key: 'accuracy',
            icon: 'CHECK',
            label: { key: 'custom.accuracy' },
            value: 94,
            format: 'PERCENT',
          },
        ],
      }),
      evaluateDefeat: () => ({
        secondaryStats: [],
        tipMessage: { key: 'custom.rush_tip' },
      }),
    };

    const policyRegistry = new OutcomeMetricsPolicyRegistry({
      fit: new LevelStarsMetricsPolicy(),
      lines: new ScoreGapMetricsPolicy(),
      sort: new ObjectivesProgressMetricsPolicy(),
      'hexa-rush': customAccuracyPolicy,
    });
    const modeRegistry = new GameModeRegistry(sampleModes);
    const victoryOutput = new VictoryOutputStore();
    const defeatOutput = new DefeatOutputStore();
    const victoryPresenter = new VictoryPresenter(victoryOutput, modeRegistry, policyRegistry);
    const defeatPresenter = new DefeatPresenter(defeatOutput, modeRegistry, policyRegistry);

    // When (Act)
    victoryPresenter.present({
      gameId: 'fit',
      title: { key: 'victory.title_level' },
      score: 1200,
      result: { kind: 'LEVEL_STARS', stars: 3, moves: 18, elapsedSeconds: 92 },
      isNewBest: false,
      hasNextLevel: true,
      canKeepPlaying: false,
      availableActions: ['NEXT_LEVEL', 'REPLAY_LEVEL', 'GO_HOME'],
    });
    const fitStats = victoryOutput.current?.secondaryStats;

    victoryPresenter.present({
      gameId: 'hexa-rush',
      title: { key: 'victory.title_level' },
      score: 4200,
      result: { kind: 'SCORE_ONLY', score: 4200 },
      isNewBest: true,
      hasNextLevel: false,
      canKeepPlaying: false,
      availableActions: ['NEW_GAME', 'GO_HOME'],
    });
    const rushStats = victoryOutput.current?.secondaryStats;

    defeatPresenter.present({
      gameId: 'lines',
      title: { key: 'defeat.title_lines' },
      reasonLabel: { key: 'defeat.reason_lines' },
      score: 980,
      reason: 'NO_PIECE_FITS',
      completedGoals: null,
      totalGoals: null,
      bestScore: 1240,
      isNewBest: false,
      tone: 'NEUTRAL',
      availableActions: ['RETRY', 'GO_HOME'],
    });
    const linesTip = defeatOutput.current?.tipMessage;

    defeatPresenter.present({
      gameId: 'sort',
      title: { key: 'defeat.title_sort' },
      reasonLabel: { key: 'defeat.reason_sort' },
      score: 410,
      reason: 'BOARD_FULL',
      completedGoals: 3,
      totalGoals: 5,
      bestScore: 520,
      isNewBest: false,
      availableActions: ['RETRY', 'GO_TO_LEVELS', 'GO_HOME'],
    });
    const sortDefeat = defeatOutput.current;

    // Then (Assert)
    expect(fitStats?.map((item) => item.key)).toEqual(['moves', 'time']);
    expect(rushStats).toEqual([
      {
        key: 'accuracy',
        icon: 'CHECK',
        label: { key: 'custom.accuracy' },
        value: 94,
        format: 'PERCENT',
      },
    ]);
    expect(linesTip).toEqual({
      key: 'defeat.close_to_best',
      parameters: { value: 260 },
    });
    expect(sortDefeat?.remainingGoalsLabel).toEqual({
      key: 'defeat.sort_remaining',
      parameters: { n: 2 },
    });
    expect(sortDefeat?.showsGridSummary).toBe(true);
  });
});

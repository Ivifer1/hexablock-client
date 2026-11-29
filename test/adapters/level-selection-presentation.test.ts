/**
 * @jest-environment node
 */
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import {
  DefaultLevelCatalogProvider,
  LevelSelectionController,
  LevelSelectionPresenter,
  LevelSelectionStateHolder,
} from '../../src/adapters/presentation';
import { LevelSelectionOutputStore } from '../../src/adapters/state';
import type { GameModeDescriptor } from '../../src/application/modes';
import type {
  ILevelCatalogProvider,
  ILevelSelectionNavigationPort,
  LevelCatalogResult,
} from '../../src/application/ports';
import type { LevelSelectionItemDTO } from '../../src/application/value-objects';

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
    controls: ['pause', 'undo', 'redo', 'rotate'],
  },
  {
    id: 'sort',
    nameKey: 'game.sort.name',
    descriptionKey: 'game.sort.desc',
    entryKind: 'LEVELS',
    progressDescriptor: 'levels',
    totalLevels: 10,
    showsStars: false,
    previewKey: 'sort',
    iconKey: 'sort',
    accentColor: '#7C3AED',
    hudComponents: ['goals', 'score'],
    controls: ['pause'],
  },
];

function makeSequentialFixture(
  total: number,
  completedStars: readonly number[],
): readonly LevelSelectionItemDTO[] {
  return Array.from({ length: total }, (_, idx) => {
    const levelNumber = idx + 1;
    if (levelNumber <= completedStars.length) {
      return {
        levelNumber,
        status: 'COMPLETED' as const,
        stars: completedStars[idx],
        bestScore: null,
      };
    }
    if (levelNumber === completedStars.length + 1) {
      return { levelNumber, status: 'AVAILABLE' as const, stars: 0, bestScore: null };
    }
    return { levelNumber, status: 'LOCKED' as const, stars: 0, bestScore: null };
  });
}

describe('Level selection presentation and controller (05 · Selección de niveles)', () => {
  function createHarness(
    provider: ILevelCatalogProvider,
    modes: readonly GameModeDescriptor[] = sampleModes,
  ) {
    const opened: { gameId: string; levelNumber: number }[] = [];
    let backCount = 0;
    const navigation: ILevelSelectionNavigationPort = {
      openLevel: (gameId, levelNumber) => opened.push({ gameId, levelNumber }),
      goBack: () => {
        backCount += 1;
      },
    };
    const registry = new GameModeRegistry(modes);
    const output = new LevelSelectionOutputStore();
    const state = new LevelSelectionStateHolder();
    const presenter = new LevelSelectionPresenter(output, registry);
    const controller = new LevelSelectionController({
      catalog: registry,
      provider,
      navigation,
      state,
      presenter,
    });

    return {
      output,
      controller,
      opened,
      getBackCount: () => backCount,
    };
  }

  it('should_present_fit_levels_with_stars_and_progress_counts_when_loaded', () => {
    // Arrange
    const provider = new DefaultLevelCatalogProvider({
      fit: makeSequentialFixture(15, [3, 2, 3, 1]),
    });
    const { output, controller } = createHarness(provider);

    // Act
    controller.load('fit');

    // Assert
    expect(output.current?.state).toBe('NORMAL');
    expect(output.current?.title).toEqual({ key: 'game.fit.name' });
    expect(output.current?.showsStars).toBe(true);
    expect(output.current?.completedCount).toBe(4);
    expect(output.current?.totalCount).toBe(15);
    expect(output.current?.levels).toHaveLength(15);
    expect(output.current?.lockedHint).toBeNull();
  });

  it('should_present_sort_levels_without_stars_when_loaded', () => {
    // Arrange
    const provider = new DefaultLevelCatalogProvider({
      sort: makeSequentialFixture(10, [0, 0]),
    });
    const { output, controller } = createHarness(provider);

    // Act
    controller.load('sort');

    // Assert
    expect(output.current?.state).toBe('NORMAL');
    expect(output.current?.title).toEqual({ key: 'game.sort.name' });
    expect(output.current?.showsStars).toBe(false);
    expect(output.current?.completedCount).toBe(2);
    expect(output.current?.totalCount).toBe(10);
    expect(output.current?.levels).toHaveLength(10);
  });

  it('should_show_locked_hint_and_not_navigate_when_selecting_locked_level', () => {
    // Arrange
    const provider = new DefaultLevelCatalogProvider({
      fit: makeSequentialFixture(15, [3, 2, 3, 1]),
    });
    const { output, controller, opened } = createHarness(provider);
    controller.load('fit');

    // Act
    controller.selectLevel(6);

    // Assert
    expect(opened).toEqual([]);
    expect(output.current?.lockedHint).toEqual({
      key: 'levels.locked_hint',
      parameters: { n: 5 },
    });
  });

  it('should_open_level_and_clear_locked_hint_when_selecting_available_or_completed_level', () => {
    // Arrange
    const provider = new DefaultLevelCatalogProvider({
      fit: makeSequentialFixture(15, [3, 2, 3, 1]),
    });
    const { output, controller, opened } = createHarness(provider);
    controller.load('fit');
    controller.selectLevel(7);

    // Act
    controller.selectLevel(5);
    controller.selectLevel(2);

    // Assert
    expect(output.current?.lockedHint).toBeNull();
    expect(opened).toEqual([
      { gameId: 'fit', levelNumber: 5 },
      { gameId: 'fit', levelNumber: 2 },
    ]);
  });

  it('should_transition_from_loading_to_error_and_recover_on_retry_when_async_provider_fails_then_succeeds', async () => {
    // Arrange
    let shouldFail = true;
    let resolveLoad: ((res: LevelCatalogResult) => void) | null = null;
    const provider: ILevelCatalogProvider = {
      loadLevels: () =>
        new Promise<LevelCatalogResult>((resolve) => {
          resolveLoad = resolve;
        }),
    };
    const { output, controller } = createHarness(provider);

    // Act — initial load enters LOADING then fails
    controller.load('fit');
    expect(output.current?.state).toBe('LOADING');
    expect(output.current?.title).toEqual({ key: 'game.fit.name' });

    resolveLoad!({ ok: false });
    await Promise.resolve();

    // Assert ERROR state with RETRY action
    expect(output.current?.state).toBe('ERROR');
    expect(output.current?.availableActions).toEqual(['RETRY']);

    // Act — retry succeeds with offline flag
    shouldFail = false;
    controller.retry();
    expect(output.current?.state).toBe('LOADING');
    resolveLoad!({
      ok: !shouldFail,
      levels: makeSequentialFixture(3, [3]),
      isOffline: true,
    });
    await Promise.resolve();

    // Assert NORMAL offline state
    expect(output.current?.state).toBe('NORMAL');
    expect(output.current?.isOffline).toBe(true);
    expect(output.current?.completedCount).toBe(1);
    expect(output.current?.totalCount).toBe(3);
  });

  it('should_present_empty_state_when_provider_returns_no_levels', () => {
    // Arrange
    const provider: ILevelCatalogProvider = {
      loadLevels: () => ({ ok: true, levels: [], isOffline: false }),
    };
    const { output, controller } = createHarness(provider);

    // Act
    controller.load('sort');

    // Assert
    expect(output.current?.state).toBe('EMPTY');
    expect(output.current?.levels).toEqual([]);
  });

  it('should_support_a_fifth_level_based_variant_without_modifying_presenter_or_controller', () => {
    // Arrange
    const fifthMode: GameModeDescriptor = {
      id: 'hexa-fill',
      nameKey: 'game.fill.name',
      descriptionKey: 'game.fill.desc',
      entryKind: 'LEVELS',
      progressDescriptor: 'levels',
      totalLevels: 6,
      showsStars: true,
      previewKey: 'hexa-fill',
      iconKey: 'hexa-fill',
      accentColor: '#E11D48',
      hudComponents: ['moves'],
      controls: ['pause'],
    };
    const provider = new DefaultLevelCatalogProvider();
    const { output, controller } = createHarness(provider, [...sampleModes, fifthMode]);

    // Act
    controller.load('hexa-fill');

    // Assert
    expect(output.current?.state).toBe('NORMAL');
    expect(output.current?.title).toEqual({ key: 'game.fill.name' });
    expect(output.current?.showsStars).toBe(true);
    expect(output.current?.totalCount).toBe(6);
    expect(output.current?.completedCount).toBe(0);
    expect(output.current?.levels[0].status).toBe('AVAILABLE');
    expect(output.current?.levels[1].status).toBe('LOCKED');
  });

  it('should_navigate_back_and_ignore_stale_async_response_when_going_back', async () => {
    // Arrange
    let resolveLoad: ((res: LevelCatalogResult) => void) | null = null;
    const provider: ILevelCatalogProvider = {
      loadLevels: () =>
        new Promise<LevelCatalogResult>((resolve) => {
          resolveLoad = resolve;
        }),
    };
    const { output, controller, getBackCount } = createHarness(provider);
    controller.load('fit');

    // Act
    controller.goBack();
    resolveLoad!({ ok: true, levels: makeSequentialFixture(5, [3]), isOffline: false });
    await Promise.resolve();

    // Assert
    expect(getBackCount()).toBe(1);
    expect(output.current?.state).toBe('LOADING');
  });
});

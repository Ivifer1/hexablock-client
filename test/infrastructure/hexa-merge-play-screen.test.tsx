import { createElement, type ReactNode } from 'react';
import {
  Pressable as mockRNPressable,
  Text as mockRNText,
  View as mockRNView,
} from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { BoardPresenter, HexGridLayout, MergeTileVisualMapper } from '../../src/adapters/board';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { InMemoryThemePreference, ThemeController } from '../../src/adapters/presentation';
import { BoardOutputStore } from '../../src/adapters/state';
import type {
  MergePlayViewDTO,
  MergeSlideDirectionDTO,
  NumericTileVisualDTO,
} from '../../src/application/dtos';
import type { IMergeGamePlayController } from '../../src/application/ports';
import { BoardBuilder } from '../../src/domain/board/board-builder';
import { HexCoord } from '../../src/domain/topology/hex-coord';
import { HexDirection } from '../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../src/domain/topology/hex-geometry-factory';
import { MergeTile } from '../../src/domain/variants/hexa-merge';
import { HexaMergePlayScreen } from '../../src/infrastructure/HexaMergePlayScreen';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({
    children,
    testID,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
  }) => mockCreateElement(mockRNView, { testID: testID ?? 'svg-root' }, children),
  G: ({
    children,
    testID,
    onPress,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
    readonly onPress?: () => void;
  }) =>
    onPress
      ? mockCreateElement(mockRNPressable, { testID, onPress }, children)
      : mockCreateElement(mockRNView, { testID }, children),
  Polygon: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
  Path: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
  Rect: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
  Circle: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
  Defs: ({ children }: { readonly children?: ReactNode }) =>
    mockCreateElement(mockRNView, {}, children),
  Pattern: ({ children }: { readonly children?: ReactNode }) =>
    mockCreateElement(mockRNView, {}, children),
  LinearGradient: ({ children }: { readonly children?: ReactNode }) =>
    mockCreateElement(mockRNView, {}, children),
  RadialGradient: ({ children }: { readonly children?: ReactNode }) =>
    mockCreateElement(mockRNView, {}, children),
  Stop: () => mockCreateElement(mockRNView, {}),
  Line: () => mockCreateElement(mockRNView, {}),
  SvgXml: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID }),
  Text: ({
    children,
    testID,
  }: {
    readonly children?: ReactNode;
    readonly testID?: string;
  }) => mockCreateElement(mockRNText, { testID }, children),
}));

function buildSampleMergeView(overrides: Partial<MergePlayViewDTO> = {}): MergePlayViewDTO {
  const geometryFactory = new HexGeometryFactory();
  const board = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(geometryFactory)
    .withRegularShape(2)
    .build()
    .setCell(new HexCoord(0, 0), new MergeTile(2))
    .setCell(new HexCoord(1, 0), new MergeTile(2048));

  const presenter = new BoardPresenter<MergeTile, HexCoord, HexDirection, NumericTileVisualDTO>({
    layout: new HexGridLayout('pointy-top'),
    visualMapper: new MergeTileVisualMapper(),
    outputPort: new BoardOutputStore<NumericTileVisualDTO>(),
  });

  return {
    gameId: 'merge',
    titleKey: 'game.merge.name',
    accentColor: 'emerald',
    board: presenter.present(board, { interactive: false }),
    score: 2048,
    bestScore: 4096,
    highestTile: 2048,
    moveCount: 12,
    canUndo: true,
    isPaused: false,
    isGameOver: false,
    isNewBest: false,
    lastPointsEarned: 2048,
    milestoneBannerValue: 2048,
    ...overrides,
  };
}

describe('HexaMergePlayScreen (FR-019..FR-024, P-14)', () => {
  it('should_render_numeric_board_score_best_six_direction_pad_and_single_undo_control', async () => {
    // Given (Arrange)
    const slidDirections: MergeSlideDirectionDTO[] = [];
    let undoCalls = 0;
    let backCalls = 0;
    let pauseCalls = 0;
    const controller: IMergeGamePlayController = {
      start: async () => undefined,
      slide: async (dir) => {
        slidDirections.push(dir);
      },
      undo: async () => {
        undoCalls += 1;
      },
      restart: async () => undefined,
      exitToHome: () => undefined,
    };
    const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'light');
    const view = buildSampleMergeView();

    // When (Act)
    const screen = await render(
      <HexaMergePlayScreen
        view={view}
        controller={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="es"
        onBack={() => {
          backCalls += 1;
        }}
        onPause={() => {
          pauseCalls += 1;
        }}
      />,
    );

    // Then (Assert): GameBoardView with numeric tiles, score/best HUD, milestone banner, always-visible Undo (no Redo), arrows hidden by default
    expect(screen.getByTestId('merge-board-view')).toBeTruthy();
    expect(screen.getByTestId('board-cell-numeric-0,0')).toBeTruthy();
    expect(screen.getByTestId('board-cell-numeric-1,0')).toBeTruthy();
    expect(screen.getByTestId('merge-score-value').props.children).toBe(2048);
    expect(screen.getByTestId('merge-best-value').props.children).toBe(4096);
    expect(screen.getByTestId('merge-milestone-banner')).toBeTruthy();
    expect(screen.getByTestId('merge-undo-button')).toBeTruthy();
    expect(screen.queryByTestId('merge-redo-button')).toBeNull();
    expect(screen.queryByTestId(`merge-dir-${HexDirection.EAST}`)).toBeNull();

    // Toggle direction controls ON, exercise 6-direction pad, then toggle OFF while Undo remains visible
    await fireEvent.press(screen.getByTestId('merge-toggle-controls-button'));
    await fireEvent.press(screen.getByTestId(`merge-dir-${HexDirection.EAST}`));
    await fireEvent.press(screen.getByTestId(`merge-dir-${HexDirection.NORTHWEST}`));
    await fireEvent.press(screen.getByTestId('merge-toggle-controls-button'));
    expect(screen.queryByTestId(`merge-dir-${HexDirection.EAST}`)).toBeNull();
    expect(screen.getByTestId('merge-undo-button')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('merge-undo-button'));
    await fireEvent.press(screen.getByTestId('merge-back-button'));
    await fireEvent.press(screen.getByTestId('game-pause-button'));

    expect(slidDirections).toEqual([HexDirection.EAST, HexDirection.NORTHWEST]);
    expect(undoCalls).toBe(1);
    expect(backCalls).toBe(1);
    expect(pauseCalls).toBe(1);
  });

  it('should_disable_undo_button_when_can_undo_is_false', async () => {
    // Given (Arrange)
    let undoCalls = 0;
    const controller: IMergeGamePlayController = {
      start: async () => undefined,
      slide: async () => undefined,
      undo: async () => {
        undoCalls += 1;
      },
      restart: async () => undefined,
      exitToHome: () => undefined,
    };
    const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'en');
    const themeController = new ThemeController(new InMemoryThemePreference(), 'light');
    const view = buildSampleMergeView({ canUndo: false, milestoneBannerValue: null });

    // When (Act)
    const screen = await render(
      <HexaMergePlayScreen
        view={view}
        controller={controller}
        textCatalog={textCatalog}
        themeController={themeController}
        locale="en"
      />,
    );
    await fireEvent.press(screen.getByTestId('merge-undo-button'));

    // Then (Assert)
    expect(screen.queryByTestId('merge-milestone-banner')).toBeNull();
    expect(undoCalls).toBe(0);
  });

  it('should_render_slide_merge_and_spawn_motion_overlay_on_turn_transition_and_restore_static_board', async () => {
    // Given (Arrange)
    jest.useFakeTimers();
    try {
      const controller: IMergeGamePlayController = {
        start: async () => undefined,
        slide: async () => undefined,
        undo: async () => undefined,
        restart: async () => undefined,
        exitToHome: () => undefined,
      };
      const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
      const themeController = new ThemeController(new InMemoryThemePreference(), 'light');
      const view = buildSampleMergeView({
        turnTransition: {
          sequenceId: 1,
          slides: [
            {
              fromKey: '-1,0',
              toKey: '1,0',
              value: 1024,
              fill: '#7C3AED',
              stroke: '#6D28D9',
              merged: true,
            },
          ],
          mergedKeys: ['1,0'],
          spawnedKey: '0,0',
          despawnedTile: {
            coordKey: '-2,0',
            value: 2,
            fill: '#64748B',
            stroke: '#475569',
          },
        },
      });

      // When (Act)
      const screen = await render(
        <HexaMergePlayScreen
          view={view}
          controller={controller}
          textCatalog={textCatalog}
          themeController={themeController}
          locale="es"
        />,
      );

      // Then (Assert): motion overlay animates slide, merge pop, spawn pop, and despawn while masking destinations
      expect(screen.getByTestId('merge-motion-overlay')).toBeTruthy();
      expect(screen.getByTestId('merge-slide-tile--1,0-1,0')).toBeTruthy();
      expect(screen.getByTestId('merge-pop-tile-1,0')).toBeTruthy();
      expect(screen.getByTestId('merge-spawn-tile-0,0')).toBeTruthy();
      expect(screen.getByTestId('merge-despawn-tile--2,0')).toBeTruthy();
      expect(screen.queryByTestId('board-cell-numeric-1,0')).toBeNull();
      expect(screen.queryByTestId('board-cell-numeric-0,0')).toBeNull();

      // When (Act): animation duration completes
      await act(async () => {
        jest.advanceTimersByTime(300);
      });

      // Then (Assert): overlay clears and static board cells are visible again
      expect(screen.queryByTestId('merge-motion-overlay')).toBeNull();
      expect(screen.getByTestId('board-cell-numeric-1,0')).toBeTruthy();
      expect(screen.getByTestId('board-cell-numeric-0,0')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('should_trigger_undo_on_cmd_z_and_ctrl_z_and_block_it_when_paused_or_unavailable', async () => {
    // Given (Arrange)
    const listeners = new Set<(event: unknown) => void>();
    const originalWindow = (globalThis as { window?: unknown }).window;
    const mockWindow = {
      ...(typeof originalWindow === 'object' && originalWindow !== null ? originalWindow : {}),
      addEventListener: jest.fn((type: string, cb: (event: unknown) => void) => {
        if (type === 'keydown') listeners.add(cb);
      }),
      removeEventListener: jest.fn((type: string, cb: (event: unknown) => void) => {
        if (type === 'keydown') listeners.delete(cb);
      }),
    };
    Object.defineProperty(globalThis, 'window', {
      value: mockWindow,
      configurable: true,
      writable: true,
    });

    try {
      let undoCalls = 0;
      const controller: IMergeGamePlayController = {
        start: async () => undefined,
        slide: async () => undefined,
        undo: async () => {
          undoCalls += 1;
        },
        restart: async () => undefined,
        exitToHome: () => undefined,
      };
      const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');
      const themeController = new ThemeController(new InMemoryThemePreference(), 'light');

      const screen = await render(
        <HexaMergePlayScreen
          view={buildSampleMergeView({ canUndo: true })}
          controller={controller}
          textCatalog={textCatalog}
          themeController={themeController}
          locale="es"
        />,
      );

      // When (Act): dispatch Cmd+Z and Ctrl+Z
      const cmdPrevent = jest.fn();
      const ctrlPrevent = jest.fn();
      await act(async () => {
        listeners.forEach((cb) =>
          cb({
            key: 'z',
            metaKey: true,
            ctrlKey: false,
            shiftKey: false,
            altKey: false,
            repeat: false,
            preventDefault: cmdPrevent,
          }),
        );
        listeners.forEach((cb) =>
          cb({
            key: 'Z',
            metaKey: false,
            ctrlKey: true,
            shiftKey: false,
            altKey: false,
            repeat: false,
            preventDefault: ctrlPrevent,
          }),
        );
      });

      // Then (Assert)
      expect(undoCalls).toBe(2);
      expect(cmdPrevent).toHaveBeenCalledTimes(1);
      expect(ctrlPrevent).toHaveBeenCalledTimes(1);

      // When (Act): pause overlay is visible -> listener detaches and shortcut does nothing
      await screen.rerender(
        <HexaMergePlayScreen
          view={buildSampleMergeView({ canUndo: true })}
          controller={controller}
          textCatalog={textCatalog}
          themeController={themeController}
          locale="es"
          isPauseOverlayVisible
        />,
      );
      expect(listeners.size).toBe(0);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  });
});

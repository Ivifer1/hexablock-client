import { createElement } from 'react';
import { View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../../src/adapters/i18n';
import type { IPauseController, LocaleCode } from '../../../src/application/ports';
import type { PauseViewDTO } from '../../../src/application/dtos';
import { APP_TEXT_CATALOG } from '../../../src/infrastructure/i18n/settingsTranslations';
import { PauseOverlay } from '../../../src/infrastructure/pause/PauseOverlay';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg' }, children as never),
  Circle: () => mockCreateElement(mockRNView, { testID: 'svg-circle' }),
  Path: () => mockCreateElement(mockRNView, { testID: 'svg-path' }),
  Polygon: () => mockCreateElement(mockRNView, { testID: 'svg-polygon' }),
  Rect: () => mockCreateElement(mockRNView, { testID: 'svg-rect' }),
  SvgXml: ({ testID }: { readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg-xml' }),
}));

function createControllerDouble(): {
  readonly controller: IPauseController;
  readonly calls: string[];
} {
  const calls: string[] = [];
  const controller: IPauseController = {
    open: (gameId, levelNumber) => calls.push(`open:${gameId}:${levelNumber ?? 'none'}`),
    resume: () => calls.push('resume'),
    requestConfirmation: (kind) => calls.push(`request:${kind}`),
    resolveConfirmation: (confirmed) => calls.push(confirmed ? 'confirm' : 'cancel'),
    openSettings: () => calls.push('openSettings'),
    handleBack: () => calls.push('handleBack'),
  };
  return { controller, calls };
}

function createOpenPauseView(overrides: Partial<PauseViewDTO> = {}): PauseViewDTO {
  return {
    isOpen: true,
    gameId: 'fit',
    title: { key: 'pause.title' },
    modeName: { key: 'game.fit.name' },
    levelLabel: { key: 'common.level_n', parameters: { n: 4 } },
    accentColor: '#D97706',
    canOpenSettings: true,
    confirmation: null,
    ...overrides,
  };
}

describe('PauseOverlay UI (08a · Pausa & 08b · Confirmación)', () => {
  const renderOverlay = async (view: PauseViewDTO, locale: LocaleCode = 'es') => {
    const { controller, calls } = createControllerDouble();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, locale);
    const screen = await render(
      <PauseOverlay
        view={view}
        controller={controller}
        textCatalog={catalog}
        locale={locale}
      />,
    );
    return { screen, calls };
  };

  it('should_render_pause_overlay_elements_and_forward_actions_when_open', async () => {
    // Given (Arrange)
    const { screen, calls } = await renderOverlay(createOpenPauseView());

    // When (Act)
    await fireEvent.press(screen.getByTestId('pause-resume-button'));
    await fireEvent.press(screen.getByTestId('pause-restart-button'));
    await fireEvent.press(screen.getByTestId('pause-settings-button'));
    await fireEvent.press(screen.getByTestId('pause-exit-button'));

    // Then (Assert)
    expect(screen.getByTestId('pause-overlay-card')).toBeTruthy();
    expect(screen.getByText('Pausa')).toBeTruthy();
    expect(screen.getByText('Hexa Fit · Nivel 4')).toBeTruthy();
    expect(screen.getByText('Reanudar')).toBeTruthy();
    expect(screen.getByText('Reiniciar')).toBeTruthy();
    expect(screen.getByLabelText('Ajustes')).toBeTruthy();
    expect(screen.getByText('Salir al menú')).toBeTruthy();
    expect(calls).toEqual(['resume', 'request:RESTART', 'openSettings', 'request:EXIT']);
  });

  it('should_render_confirmation_dialog_and_forward_cancel_and_confirm_when_pending', async () => {
    // Given (Arrange)
    const view = createOpenPauseView({
      confirmation: {
        kind: 'EXIT',
        title: { key: 'pause.exit' },
        message: { key: 'pause.exit_confirm' },
        cancelLabel: { key: 'pause.keep_playing' },
        confirmLabel: { key: 'pause.exit_action' },
      },
    });
    const { screen, calls } = await renderOverlay(view);

    // When (Act)
    await fireEvent.press(screen.getByTestId('pause-confirm-cancel-button'));
    await fireEvent.press(screen.getByTestId('pause-confirm-accept-button'));

    // Then (Assert)
    expect(screen.getByTestId('pause-confirm-dialog')).toBeTruthy();
    expect(screen.queryByTestId('pause-overlay-card')).toBeNull();
    expect(screen.getByText('Salir al menú')).toBeTruthy();
    expect(screen.getByText('¿Salir al menú? Perderás el avance actual.')).toBeTruthy();
    expect(calls).toEqual(['cancel', 'confirm']);
  });

  it('should_hide_settings_button_when_can_open_settings_is_false', async () => {
    // Given (Arrange) & When (Act)
    const { screen } = await renderOverlay(
      createOpenPauseView({ canOpenSettings: false }),
    );

    // Then (Assert)
    expect(screen.queryByTestId('pause-settings-button')).toBeNull();
    expect(screen.getByTestId('pause-resume-button')).toBeTruthy();
  });

  it('should_render_spanish_and_english_labels_from_text_catalog', async () => {
    // Given (Arrange) & When (Act)
    const { screen } = await renderOverlay(
      createOpenPauseView({
        gameId: 'lines',
        modeName: { key: 'game.lines.name' },
        levelLabel: null,
      }),
      'en',
    );

    // Then (Assert)
    expect(screen.getByText('Paused')).toBeTruthy();
    expect(screen.getByText('Hexa Lines')).toBeTruthy();
    expect(screen.getByText('Resume')).toBeTruthy();
    expect(screen.getByText('Restart')).toBeTruthy();
    expect(screen.getByLabelText('Settings')).toBeTruthy();
    expect(screen.getByText('Exit to menu')).toBeTruthy();
  });

  it('should_render_nothing_when_pause_overlay_is_closed', async () => {
    // Given (Arrange) & When (Act)
    const { screen } = await renderOverlay(createOpenPauseView({ isOpen: false }));

    // Then (Assert)
    expect(screen.queryByTestId('pause-overlay-card')).toBeNull();
    expect(screen.queryByTestId('pause-confirm-dialog')).toBeNull();
  });

  it('should_handle_back_when_pressing_backdrop_outside_card', async () => {
    // Given (Arrange)
    const { screen, calls } = await renderOverlay(createOpenPauseView());

    // When (Act)
    await fireEvent.press(screen.getByTestId('pause-overlay-backdrop'));

    // Then (Assert)
    expect(calls).toEqual(['handleBack']);
  });

  it('should_render_back_to_levels_confirmation_dialog_when_kind_is_exit_to_levels', async () => {
    // Given (Arrange) & When (Act)
    const { screen } = await renderOverlay(
      createOpenPauseView({
        confirmation: {
          kind: 'EXIT_TO_LEVELS',
          title: { key: 'pause.exit_levels' },
          message: { key: 'pause.exit_levels_confirm' },
          cancelLabel: { key: 'pause.keep_playing' },
          confirmLabel: { key: 'pause.exit_levels_action' },
        },
      }),
      'es',
    );

    // Then (Assert)
    expect(screen.getByText('Volver a niveles')).toBeTruthy();
    expect(screen.getByText('¿Volver a niveles? Perderás el avance actual.')).toBeTruthy();
  });
});

import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import type { PauseViewDTO } from '../../src/application/dtos';
import type { IPauseController } from '../../src/application/ports';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { PauseOverlay } from '../../src/infrastructure/pause';

const OPEN_PAUSE_VIEW: PauseViewDTO = {
  isOpen: true,
  gameId: 'lines',
  title: { key: 'pause.title' },
  modeName: { key: 'game.lines.name' },
  levelLabel: null,
  accentColor: '#0891B2',
  canOpenSettings: true,
  confirmation: null,
};

function createStubPauseController(): IPauseController {
  return {
    open: jest.fn(),
    resume: jest.fn(),
    requestConfirmation: jest.fn(),
    resolveConfirmation: jest.fn(),
    openSettings: jest.fn(),
    handleBack: jest.fn(),
  };
}

describe('PauseOverlay quick audio toggles', () => {
  it('should_toggle_sfx_and_music_when_pause_audio_controls_are_pressed', async () => {
    // Given
    const onToggleSfx = jest.fn();
    const onToggleMusic = jest.fn();
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');

    const { getByTestId } = await render(
      <PauseOverlay
        view={OPEN_PAUSE_VIEW}
        controller={createStubPauseController()}
        textCatalog={catalog}
        locale="es"
        audioControls={{
          sfxEnabled: true,
          musicEnabled: false,
          onToggleSfx,
          onToggleMusic,
        }}
      />,
    );

    // When
    await fireEvent.press(getByTestId('pause-sfx-toggle'));
    await fireEvent.press(getByTestId('pause-music-toggle'));

    // Then
    expect(onToggleSfx).toHaveBeenCalledWith(false);
    expect(onToggleMusic).toHaveBeenCalledWith(true);
  });
});

import { StaticTextCatalog } from '../../../src/adapters/i18n';
import { APP_TEXT_CATALOG } from '../../../src/infrastructure/i18n/settingsTranslations';
import { fireEvent, render } from '@testing-library/react-native';
import { LevelSelectionScreen } from '../../../src/infrastructure/LevelSelectionScreen';
import { OnlineSortPanel } from '../../../src/infrastructure/online/OnlineSortPanel';
import { LIGHT_THEME } from '../../../src/infrastructure/theme';
import { MatchTestAPI } from '../../support/online/MatchTestAPI';

describe('Online Sort entry and experience', () => {
  it('should_render_online_button_in_level_selection_and_open_mini_map_lobby', async () => {
    // Given
    const api = new MatchTestAPI();
    const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG);
    const screen = await render(
      <LevelSelectionScreen
        view={{
          gameId: 'sort',
          title: { key: 'game.sort.name' },
          accentColor: 'cyan',
          state: 'NORMAL',
          levels: [
            { levelNumber: 1, status: 'CURRENT', stars: 0, bestScore: null },
          ],
          showsStars: false,
          isOffline: false,
          lockedHint: null,
          availableActions: [],
          completedCount: 0,
          totalCount: 1,
        }}
        controller={{
          load: () => undefined,
          selectLevel: () => undefined,
          goBack: () => undefined,
          retry: () => undefined,
        }}
        textCatalog={textCatalog}
        locale="es"
        headerAction={
          <OnlineSortPanel
            textCatalog={textCatalog}
            create={() => api.controller}
            friends={[
              {
                friendshipId: 'friendship',
                username: 'Luis',
                status: 'accepted',
                createdAt: '',
                acceptedAt: '',
              },
            ]}
            theme={LIGHT_THEME}
            isDark={false}
            locale="es"
            triggerLabel={textCatalog.resolve('online.button_short', 'es')}
            triggerTestID="level-selection-online-button"
          />
        }
      />,
    );

    // When
    await fireEvent.press(screen.getByTestId('level-selection-online-button'));

    // Then
    expect(await screen.findByTestId('online-level-preview-card')).toBeTruthy();
    await fireEvent.press(await screen.findByText('Retar a Luis'));
    api.thenInvitationSent();
    expect(await screen.findByTestId('online-active-play-viewport')).toBeTruthy();
    expect(await screen.findByText('03:00')).toBeTruthy();
    expect(screen.getByTestId('online-opponent-board-card')).toBeTruthy();
    expect(screen.queryByText('Pausa')).toBeNull();
  });

  it('should_render_skeleton_loading_states_while_lobby_levels_and_friends_are_loading', async () => {
    // Given
    const pendingFriends = new Promise<never[]>(() => undefined);
    const pendingRefresh = new Promise<void>(() => undefined);
    const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG);
    const screen = await render(
      <OnlineSortPanel
        textCatalog={textCatalog}
        create={() => ({
          refresh: () => pendingRefresh,
          open: () => Promise.resolve(),
          invite: () => Promise.resolve(),
          ready: () => Promise.resolve(),
          play: () => Promise.resolve(),
          abandon: () => Promise.resolve(),
          close: () => undefined,
          view: () => ({ levels: [], matches: [], canPlay: false, busy: true }),
        })}
        loadFriends={() => pendingFriends}
        theme={LIGHT_THEME}
        isDark={false}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByText('Hexa Sort en línea'));

    // Then
    expect(await screen.findByTestId('online-lobby-levels-skeleton')).toBeTruthy();
    expect(screen.getByTestId('online-lobby-friends-skeleton')).toBeTruthy();
  });

  it('should_display_animated_outcome_card_when_match_finishes', async () => {
    // Given
    const api = new MatchTestAPI().givenWin();
    const textCatalog = new StaticTextCatalog(APP_TEXT_CATALOG);
    const screen = await render(
      <OnlineSortPanel
        textCatalog={textCatalog}
        create={() => api.controller}
        friends={[]}
        theme={LIGHT_THEME}
        isDark={false}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByText('Hexa Sort en línea'));
    await fireEvent.press(await screen.findByText(/Abrir/));

    // Then
    expect(await screen.findByTestId('online-outcome-win')).toBeTruthy();
    expect(screen.getByTestId('online-outcome-title')).toBeTruthy();
  });
});

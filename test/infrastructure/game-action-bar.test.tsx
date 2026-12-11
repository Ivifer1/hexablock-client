import { fireEvent, render } from '@testing-library/react-native';
import { GameActionBar } from '../../src/infrastructure/game/GameActionBar';
import { DARK_THEME, LIGHT_THEME } from '../../src/infrastructure/theme';

describe('GameActionBar', () => {
  it('should_render_unified_actions_and_invoke_press_handlers_only_when_enabled', async () => {
    // Given (Arrange)
    const onUndo = jest.fn();
    const onPlay = jest.fn();

    // When (Act)
    const screen = await render(
      <GameActionBar
        testID="game-action-bar"
        theme={DARK_THEME}
        isDark
        accentColor={DARK_THEME.modeAccents.cyan}
        actions={[
          {
            key: 'undo',
            testID: 'action-undo',
            label: 'Deshacer',
            disabled: true,
            onPress: onUndo,
          },
          {
            key: 'play',
            testID: 'action-play',
            label: 'Jugar mano',
            tone: 'primary',
            flex: 1.35,
            onPress: onPlay,
          },
        ]}
      />,
    );

    await fireEvent.press(screen.getByTestId('action-undo'));
    await fireEvent.press(screen.getByTestId('action-play'));

    // Then (Assert)
    expect(screen.getByTestId('game-action-bar')).toBeTruthy();
    expect(onUndo).not.toHaveBeenCalled();
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('should_render_nothing_when_action_list_is_empty', async () => {
    // Given / When (Act)
    const screen = await render(
      <GameActionBar
        testID="empty-action-bar"
        theme={LIGHT_THEME}
        isDark={false}
        accentColor={LIGHT_THEME.primary}
        actions={[]}
      />,
    );

    // Then (Assert)
    expect(screen.queryByTestId('empty-action-bar')).toBeNull();
  });
});

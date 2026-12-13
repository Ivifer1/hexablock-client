import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { GameScreenLayout } from '../../src/infrastructure/game/GameScreenLayout';
import {
  buildGameTutorialContent,
  type GameTutorialVariantId,
} from '../../src/infrastructure/game/GameTutorialSheet';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { DARK_THEME } from '../../src/infrastructure/theme';

const ALL_VARIANTS: readonly GameTutorialVariantId[] = [
  'lines',
  'sort',
  'fit',
  'merge',
  'relic',
];

describe('GameTutorialSheet & BottomSheetModal', () => {
  it('should_resolve_complete_localized_tutorial_content_when_building_for_every_variant', () => {
    // Arrange
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');

    // Act & Assert

    for (const locale of ['es', 'en'] as const) {
      for (const variant of ALL_VARIANTS) {
        const content = buildGameTutorialContent(variant, `Hexa ${variant}`, catalog, locale);

        expect(content.variant).toBe(variant);
        expect(content.heading).toContain(`Hexa ${variant}`);
        expect(content.subtitle).toBeTruthy();
        expect(content.subtitle).not.toContain('tutorial.');
        expect(content.steps).toHaveLength(3);
        for (const step of content.steps) {
          expect(step.title).not.toContain('tutorial.');
          expect(step.description).not.toContain('tutorial.');
        }
        expect(content.tip).toBeTruthy();
        expect(content.tip).not.toContain('tutorial.');
        expect(content.closeLabel).not.toContain('tutorial.');
        expect(content.nextLabel).not.toContain('tutorial.');
        expect(content.prevLabel).not.toContain('tutorial.');
        expect(content.formatStepCounter(1, 3)).not.toContain('tutorial.');
      }
    }
  });

  it('should_navigate_carousel_steps_and_close_when_pressing_final_cta', async () => {
    // Arrange
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');

    const { getByTestId, queryByTestId, getByText } = await render(
      <GameScreenLayout
        title="Hexa Sort"
        gameId="sort"
        textCatalog={catalog}
        locale="es"
        pauseLabel="Pausa"
        transitionKey="test-tutorial"
        theme={DARK_THEME}
        isDark
        accentColor="#10B981"
        primaryMetrics={[{ key: 'score', label: 'Puntos', value: '0' }]}
        stats={[]}
        board={<Text>Board</Text>}
        tray={<Text>Tray</Text>}
        onPausePress={jest.fn()}
      />,
    );

    // Act & Assert

    expect(queryByTestId('game-tutorial-sheet')).toBeNull();

    await fireEvent.press(getByTestId('game-tutorial-info-button'));

    expect(getByTestId('game-tutorial-sheet')).toBeTruthy();
    expect(getByTestId('bottom-sheet-handle')).toBeTruthy();
    expect(getByText('Cómo jugar Hexa Sort')).toBeTruthy();
    expect(getByText('Paso 1 de 3')).toBeTruthy();
    expect(getByText('Coloca la siguiente pila')).toBeTruthy();

    await fireEvent.press(getByTestId('game-tutorial-next-button'));
    expect(getByText('Paso 2 de 3')).toBeTruthy();
    expect(getByText('Fusión en cascada')).toBeTruthy();

    await fireEvent.press(getByTestId('game-tutorial-next-button'));
    expect(getByText('Paso 3 de 3')).toBeTruthy();
    expect(getByText('Completa la meta')).toBeTruthy();

    await fireEvent.press(getByTestId('game-tutorial-dismiss-button'));
    await waitFor(() => {
      expect(queryByTestId('game-tutorial-sheet')).toBeNull();
    });
  });

  it('should_close_bottom_sheet_when_tapping_backdrop_outside', async () => {
    // Arrange
    const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');

    const { getByTestId, queryByTestId } = await render(
      <GameScreenLayout
        title="Hexa Lines"
        gameId="lines"
        textCatalog={catalog}
        locale="es"
        pauseLabel="Pausa"
        transitionKey="test-tutorial-backdrop"
        theme={DARK_THEME}
        isDark
        accentColor="#0891B2"
        primaryMetrics={[{ key: 'score', label: 'Puntos', value: '0' }]}
        stats={[]}
        board={<Text>Board</Text>}
        tray={<Text>Tray</Text>}
        onPausePress={jest.fn()}
      />,
    );

    // Act
    await fireEvent.press(getByTestId('game-tutorial-info-button'));
    await fireEvent.press(getByTestId('bottom-sheet-backdrop'));

    // Assert
    await waitFor(() => {
      expect(queryByTestId('game-tutorial-sheet')).toBeNull();
    });
  });
});

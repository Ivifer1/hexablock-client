import { createElement } from 'react';
import { View as mockRNView } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import { APP_TEXT_CATALOG } from '../../src/infrastructure/i18n/settingsTranslations';
import { TemporaryMatchScreen } from '../../src/infrastructure/TemporaryMatchScreen';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockRNView, { testID: testID ?? 'svg' }, children as never),
  Circle: () => mockCreateElement(mockRNView, { testID: 'svg-circle' }),
  Path: () => mockCreateElement(mockRNView, { testID: 'svg-path' }),
  Polygon: () => mockCreateElement(mockRNView, { testID: 'svg-polygon' }),
  Rect: () => mockCreateElement(mockRNView, { testID: 'svg-rect' }),
  SvgXml: ({ xml, testID }: { readonly xml: string; readonly testID?: string }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-xml',
      accessibilityLabel: xml,
    }),
}));

describe('TemporaryMatchScreen UI', () => {
  const catalog = new StaticTextCatalog(APP_TEXT_CATALOG, 'es');

  it('should_trigger_victory_and_defeat_previews_when_both_are_available', async () => {
    // Given
    const onPreviewVictory = jest.fn();
    const onPreviewDefeat = jest.fn();
    const onBack = jest.fn();
    const screen = await render(
      <TemporaryMatchScreen
        gameTitle="Hexa Sort"
        levelNumber={3}
        canPreviewVictory
        canPreviewDefeat
        onPreviewVictory={onPreviewVictory}
        onPreviewDefeat={onPreviewDefeat}
        onBack={onBack}
        textCatalog={catalog}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByTestId('temp-match-view-victory-button'));
    await fireEvent.press(screen.getByTestId('temp-match-view-defeat-button'));
    await fireEvent.press(screen.getByTestId('temp-match-back-button'));

    // Then
    expect(screen.getByText('Hexa Sort')).toBeTruthy();
    expect(screen.getByText('Nivel 3')).toBeTruthy();
    expect(onPreviewVictory).toHaveBeenCalledTimes(1);
    expect(onPreviewDefeat).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('should_disable_defeat_button_and_show_hint_when_mode_has_no_defeat', async () => {
    // Given
    const onPreviewDefeat = jest.fn();
    const screen = await render(
      <TemporaryMatchScreen
        gameTitle="Hexa Fit"
        levelNumber={1}
        canPreviewVictory
        canPreviewDefeat={false}
        onPreviewVictory={jest.fn()}
        onPreviewDefeat={onPreviewDefeat}
        onBack={jest.fn()}
        textCatalog={catalog}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByTestId('temp-match-view-defeat-button'));

    // Then
    expect(screen.getByTestId('temp-match-defeat-hint')).toBeTruthy();
    expect(onPreviewDefeat).not.toHaveBeenCalled();
  });

  it('should_disable_victory_button_and_show_hint_when_mode_has_no_victory', async () => {
    // Given
    const onPreviewVictory = jest.fn();
    const screen = await render(
      <TemporaryMatchScreen
        gameTitle="Hexa Lines"
        canPreviewVictory={false}
        canPreviewDefeat
        onPreviewVictory={onPreviewVictory}
        onPreviewDefeat={jest.fn()}
        onBack={jest.fn()}
        textCatalog={catalog}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByTestId('temp-match-view-victory-button'));

    // Then
    expect(screen.getByTestId('temp-match-victory-hint')).toBeTruthy();
    expect(onPreviewVictory).not.toHaveBeenCalled();
  });

  it('should_render_pause_button_and_invoke_on_pause_when_provided', async () => {
    // Given
    const onPause = jest.fn();
    const screen = await render(
      <TemporaryMatchScreen
        gameTitle="Hexa Fit"
        levelNumber={4}
        canPreviewVictory
        canPreviewDefeat={false}
        onPreviewVictory={jest.fn()}
        onPreviewDefeat={jest.fn()}
        onBack={jest.fn()}
        onPause={onPause}
        textCatalog={catalog}
        locale="es"
      />,
    );

    // When
    await fireEvent.press(screen.getByTestId('temp-match-pause-button'));

    // Then
    expect(onPause).toHaveBeenCalledTimes(1);
  });
});

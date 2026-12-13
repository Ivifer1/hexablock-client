import { render } from '@testing-library/react-native';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import type { IThemeController } from '../../src/application/ports';
import { PointsScreen } from '../../src/infrastructure/PointsScreen';
import { LevelSelectionStateCard } from '../../src/infrastructure/level-selection/LevelSelectionStateCard';
import { DARK_THEME, LIGHT_THEME } from '../../src/infrastructure/theme';
import { Skeleton } from '../../src/infrastructure/ui';

function createThemeController(): IThemeController {
  return {
    getMode: () => 'light',
    setMode: () => undefined,
    toggleTheme: () => 'dark',
    subscribe: () => () => undefined,
  };
}

describe('Skeleton loading states', () => {
  it('should_render_skeleton_placeholder_when_configured_with_dimensions_and_theme', async () => {
    // Arrange
    const props = { width: 120, height: 16, radius: 8 };

    // Act
    const { getByTestId } = await render(
      <Skeleton
        testID="sample-skeleton"
        width={props.width}
        height={props.height}
        radius={props.radius}
        theme={DARK_THEME}
        isDark
      />,
    );

    // Assert
    const node = getByTestId('sample-skeleton');
    expect(node.props.style).toEqual(
      expect.objectContaining({
        width: 120,
        height: 16,
        borderRadius: 8,
      }),
    );
  });

  it('should_render_points_skeleton_when_points_screen_is_loading', async () => {
    // Arrange & Act
    const { getByTestId } = await render(
      <PointsScreen
        displayName="Alice"
        isAuthenticated
        entries={[]}
        isLoading
        textCatalog={new StaticTextCatalog({})}
        themeController={createThemeController()}
        locale="es"
        onBackHome={() => undefined}
        onOpenSettings={() => undefined}
        onOpenAuth={() => undefined}
      />,
    );

    // Assert
    expect(getByTestId('points-loading-skeleton')).toBeTruthy();
  });

  it('should_render_level_selection_skeleton_grid_when_kind_is_loading', async () => {
    // Arrange & Act
    const { getByTestId } = await render(
      <LevelSelectionStateCard
        kind="LOADING"
        message="Cargando niveles…"
        theme={LIGHT_THEME}
        isDark={false}
      />,
    );

    // Assert
    expect(getByTestId('level-selection-loading-indicator')).toBeTruthy();
  });
});

import { createElement } from 'react';
import { Text, View } from 'react-native';
import { render } from '@testing-library/react-native';
import {
  EmblemMedal,
  ShapeMarker,
  type EmblemShapeStrategy,
} from '../../src/infrastructure/ui/EmblemMedal';

const mockCreateElement = createElement;
const mockView = View;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: ({ children, testID }: { readonly children?: unknown; readonly testID?: string }) =>
    mockCreateElement(mockView, { testID: testID ?? 'svg' }, children as never),
  Path: () => mockCreateElement(mockView, { testID: 'svg-path' }),
}));

describe('EmblemMedal & ShapeMarker (OCP Strategy)', () => {
  it('should_render_default_hex_emblem_and_centered_icon', async () => {
    // Given & When
    const screen = await render(
      <EmblemMedal
        testID="test-medal"
        color="#0891B2"
        icon={<Text testID="medal-glyph">T</Text>}
      />,
    );

    // Then
    expect(screen.getByTestId('test-medal')).toBeTruthy();
    expect(screen.getByTestId('medal-glyph')).toBeTruthy();
    expect(screen.getAllByTestId('svg-path')).toHaveLength(2);
  });

  it('should_delegate_silhouette_rendering_to_custom_shape_strategy_without_modifying_component', async () => {
    // Given: a triangle shape strategy injected at runtime
    const triangleStrategy: EmblemShapeStrategy = ({ size, fillColor }) => (
      <View testID={`triangle-shape-${size}-${fillColor}`} />
    );

    // When
    const screen = await render(
      <View>
        <EmblemMedal
          testID="triangle-medal"
          color="#DC2626"
          size={64}
          shapeStrategy={triangleStrategy}
          icon={<Text>X</Text>}
        />
        <ShapeMarker
          testID="triangle-marker"
          color="#0891B2"
          size={12}
          shapeStrategy={triangleStrategy}
        />
      </View>,
    );

    // Then
    expect(screen.getByTestId('triangle-shape-64-#DC2626')).toBeTruthy();
    expect(screen.getByTestId('triangle-shape-12-#0891B2')).toBeTruthy();
  });
});

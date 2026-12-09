import { createElement } from 'react';
import { Text, View as mockRNView } from 'react-native';
import { render } from '@testing-library/react-native';
import { NUMERIC_TILE_PALETTE } from '../../src/infrastructure/board/renderers/NumericTileContentRenderer';
import { CELL_COLOR_PALETTE } from '../../src/infrastructure/game/HexTileSvg';
import {
  HEXA_FIT_PREVIEW_SVG,
  HEXA_LINES_PREVIEW_SVG,
  HEXA_MERGE_PREVIEW_SVG,
  HEXA_SORT_PREVIEW_SVG,
  HomePreviewVisual,
  ImageHomePreview,
  SvgHomePreview,
  type HomePreviewRenderProps,
  type IHomePreview,
} from '../../src/infrastructure/home-previews';

const mockCreateElement = createElement;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  SvgXml: ({
    xml,
    width,
    height,
    testID,
  }: {
    readonly xml: string;
    readonly width: number;
    readonly height: number;
    readonly testID?: string;
  }) =>
    mockCreateElement(mockRNView, {
      testID: testID ?? 'svg-xml',
      accessibilityLabel: xml,
      style: { width, height },
    }),
}));

describe('Home preview polymorphism (IHomePreview)', () => {
  it('should_render_svg_preview_when_using_svg_home_preview', async () => {
    // Arrange
    const preview = new SvgHomePreview('<svg data-test="lines" />');

    // Act
    const { getByTestId } = await render(
      <HomePreviewVisual preview={preview} size={120} testID="home-center-preview" />,
    );

    // Assert
    const node = getByTestId('home-center-preview');
    expect(node.props.accessibilityLabel).toBe('<svg data-test="lines" />');
    expect(node.props.style).toEqual({ width: 120, height: 120 });
  });

  it('should_render_image_preview_when_using_image_home_preview', async () => {
    // Arrange
    const source = { uri: 'https://example.com/preview.png' };
    const preview = new ImageHomePreview(source);

    // Act
    const { getByTestId } = await render(
      <HomePreviewVisual preview={preview} size={140} testID="home-center-preview" />,
    );

    // Assert
    const node = getByTestId('home-center-preview');
    expect(node.props.source).toEqual(source);
    expect(node.props.style).toEqual({ width: 140, height: 140 });
    expect(node.props.resizeMode).toBe('contain');
  });

  it('should_render_custom_preview_strategy_without_modifying_home_preview_visual_when_new_format_is_added', async () => {
    // Arrange: simulate a future animated/video preview format honoring reduceMotion
    class MotionAwareVideoPreview implements IHomePreview {
      public constructor(
        private readonly videoLabel: string,
        private readonly posterLabel: string,
      ) {}

      public render({ testID, reduceMotion }: HomePreviewRenderProps) {
        return (
          <Text testID={testID}>
            {reduceMotion ? this.posterLabel : this.videoLabel}
          </Text>
        );
      }
    }

    const preview = new MotionAwareVideoPreview('video-loop', 'static-poster');

    // Act
    const animatedRender = await render(
      <HomePreviewVisual
        preview={preview}
        size={140}
        testID="home-center-preview"
        reduceMotion={false}
      />,
    );
    const reducedRender = await render(
      <HomePreviewVisual
        preview={preview}
        size={140}
        testID="home-center-preview"
        reduceMotion
      />,
    );

    // Assert
    expect(animatedRender.getByText('video-loop')).toBeTruthy();
    expect(reducedRender.getByText('static-poster')).toBeTruthy();
  });
});

describe('Authentic game preview SVGs', () => {
  it('should_render_full_bleed_hexa_lines_with_gold_completed_line', () => {
    expect(HEXA_LINES_PREVIEW_SVG).toContain('clip-path="url(#lines-hex-clip)"');
    expect(HEXA_LINES_PREVIEW_SVG).toContain('#F59E0B');
    expect(HEXA_LINES_PREVIEW_SVG).toContain('#FDE68A');
    expect(HEXA_LINES_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.cyan);
  });

  it('should_render_full_bleed_hexa_merge_with_numeric_palette_and_hero_tile', () => {
    expect(HEXA_MERGE_PREVIEW_SVG).toContain('clip-path="url(#merge-hex-clip)"');
    expect(HEXA_MERGE_PREVIEW_SVG).toContain(NUMERIC_TILE_PALETTE[64].fill);
    expect(HEXA_MERGE_PREVIEW_SVG).toContain(NUMERIC_TILE_PALETTE[128].fill);
    expect(HEXA_MERGE_PREVIEW_SVG).toContain('>64</text>');
    expect(HEXA_MERGE_PREVIEW_SVG).toContain('>128</text>');
    expect(HEXA_MERGE_PREVIEW_SVG).toContain('stroke-width="2.2"');
  });

  it('should_render_full_bleed_hexa_sort_with_layered_stacks_and_badges', () => {
    const textMatches = HEXA_SORT_PREVIEW_SVG.match(/<text /g) ?? [];
    expect(HEXA_SORT_PREVIEW_SVG).toContain('clip-path="url(#sort-hex-clip)"');
    expect(textMatches.length).toBeGreaterThanOrEqual(8);
    expect(HEXA_SORT_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.violet);
    expect(HEXA_SORT_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.emerald);
    expect(HEXA_SORT_PREVIEW_SVG).toContain('>6</text>');
  });

  it('should_render_full_bleed_hexa_fit_with_clean_solid_pieces_and_target_gap', () => {
    const lineMatches = HEXA_FIT_PREVIEW_SVG.match(/<line /g) ?? [];
    const circleMatches = HEXA_FIT_PREVIEW_SVG.match(/<circle /g) ?? [];
    expect(HEXA_FIT_PREVIEW_SVG).toContain('clip-path="url(#fit-hex-clip)"');
    // Clean solid pieces without geometric connector lines
    expect(lineMatches).toHaveLength(0);
    // 3 empty target gap dots in the center
    expect(circleMatches).toHaveLength(3);
    expect(HEXA_FIT_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.emerald);
    expect(HEXA_FIT_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.amber);
    expect(HEXA_FIT_PREVIEW_SVG).toContain(CELL_COLOR_PALETTE.violet);
  });
});

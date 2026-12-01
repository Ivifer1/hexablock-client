import type { ReactNode } from 'react';
import { Circle } from 'react-native-svg';
import type { CellContentRenderContext, ICellContentRenderer } from './ICellContentRenderer';

const DEFAULT_DOT_RADIUS_RATIO = 0.34;

/**
 * DefaultCellContentRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Minimal geometry-agnostic fallback renderer for occupied cells when a screen
 * has not supplied a variant-specific ICellContentRenderer yet.
 */
export class DefaultCellContentRenderer implements ICellContentRenderer<unknown> {
  public renderContent({ cell, accentColor }: CellContentRenderContext<unknown>): ReactNode {
    if (!cell.occupied) {
      return null;
    }

    return (
      <Circle
        testID={`board-cell-content-${cell.coordKey}`}
        cx={cell.center.x}
        cy={cell.center.y}
        r={cell.radius * DEFAULT_DOT_RADIUS_RATIO}
        fill={accentColor}
      />
    );
  }
}

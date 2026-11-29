import type { ReactNode } from 'react';
import { Circle, G, Line } from 'react-native-svg';
import type { BoardCellViewDTO } from '../../../application/value-objects/board-view.dto';
import { TINT_RATIO, blendHex } from '../../theme';
import type { BoardOverlayRenderContext, IBoardOverlayRenderer } from '../IBoardOverlayRenderer';
import type { CellVisualSurface } from '../PolygonCellShapeRenderer';

export interface ConnectedCellVisual extends CellVisualSurface {
  readonly pieceId?: string;
  readonly linkColor?: string;
  readonly nodeColor?: string;
}

export interface ConnectedPieceOverlayRendererOptions {
  /** Maximum center-to-center distance ratio relative to `cell.radius` for linking neighbors. */
  readonly maxNeighborDistanceFactor?: number;
  readonly linkWidthRatio?: number;
  readonly nodeRadiusRatio?: number;
  readonly linkOpacity?: number;
}

const DEFAULT_NEIGHBOR_DISTANCE_FACTOR = 2.15;
const DEFAULT_LINK_WIDTH_RATIO = 0.1;
const DEFAULT_NODE_RADIUS_RATIO = 0.13;
const DEFAULT_LINK_OPACITY = 0.85;

function distanceBetween(a: BoardCellViewDTO<ConnectedCellVisual>, b: BoardCellViewDTO<ConnectedCellVisual>): number {
  const dx = a.center.x - b.center.x;
  const dy = a.center.y - b.center.y;
  return Math.hypot(dx, dy);
}

/**
 * ConnectedPieceOverlayRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Foreground SVG overlay that draws geometric connector links and center nodes
 * between adjacent cells belonging to the same placed poly-piece (matching
 * Stitch 09b — Hexa Fit). Works on any polygon grid without mode conditionals.
 */
export class ConnectedPieceOverlayRenderer
  implements IBoardOverlayRenderer<ConnectedCellVisual>
{
  private readonly maxNeighborDistanceFactor: number;
  private readonly linkWidthRatio: number;
  private readonly nodeRadiusRatio: number;
  private readonly linkOpacity: number;

  public constructor(options: ConnectedPieceOverlayRendererOptions = {}) {
    this.maxNeighborDistanceFactor =
      options.maxNeighborDistanceFactor ?? DEFAULT_NEIGHBOR_DISTANCE_FACTOR;
    this.linkWidthRatio = options.linkWidthRatio ?? DEFAULT_LINK_WIDTH_RATIO;
    this.nodeRadiusRatio = options.nodeRadiusRatio ?? DEFAULT_NODE_RADIUS_RATIO;
    this.linkOpacity = options.linkOpacity ?? DEFAULT_LINK_OPACITY;
  }

  public renderOverlay({
    board,
    theme,
  }: BoardOverlayRenderContext<ConnectedCellVisual>): ReactNode {
    const groups = new Map<string, BoardCellViewDTO<ConnectedCellVisual>[]>();

    for (const cell of board.cells) {
      const pieceId = cell.visual?.pieceId;
      if (!cell.occupied || !pieceId) {
        continue;
      }
      const existing = groups.get(pieceId);
      if (existing) {
        existing.push(cell);
      } else {
        groups.set(pieceId, [cell]);
      }
    }

    if (groups.size === 0) {
      return null;
    }

    const elements: ReactNode[] = [];

    for (const [pieceId, pieceCells] of groups.entries()) {
      const sample = pieceCells[0];
      const linkColor =
        sample.visual?.linkColor ??
        (sample.visual?.fill
          ? blendHex(theme.primaryFg, sample.visual.fill, TINT_RATIO.soft)
          : theme.primaryFg);
      const nodeColor = sample.visual?.nodeColor ?? theme.primaryFg;

      for (let i = 0; i < pieceCells.length; i += 1) {
        const current = pieceCells[i];
        const maxDistance = current.radius * this.maxNeighborDistanceFactor;

        for (let j = i + 1; j < pieceCells.length; j += 1) {
          const neighbor = pieceCells[j];
          if (distanceBetween(current, neighbor) <= maxDistance) {
            elements.push(
              <Line
                key={`link-${pieceId}-${current.coordKey}-${neighbor.coordKey}`}
                testID={`board-piece-link-${pieceId}-${current.coordKey}-${neighbor.coordKey}`}
                x1={current.center.x}
                y1={current.center.y}
                x2={neighbor.center.x}
                y2={neighbor.center.y}
                stroke={linkColor}
                strokeWidth={Math.max(2, current.radius * this.linkWidthRatio)}
                strokeLinecap="round"
                opacity={this.linkOpacity}
              />,
            );
          }
        }
      }

      for (const cell of pieceCells) {
        elements.push(
          <Circle
            key={`node-${pieceId}-${cell.coordKey}`}
            testID={`board-piece-node-${pieceId}-${cell.coordKey}`}
            cx={cell.center.x}
            cy={cell.center.y}
            r={Math.max(2.5, cell.radius * this.nodeRadiusRatio)}
            fill={nodeColor}
          />,
        );
      }
    }

    return <G testID="board-connected-pieces-overlay">{elements}</G>;
  }
}

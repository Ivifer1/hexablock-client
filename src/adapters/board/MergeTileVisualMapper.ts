import type { NumericTileVisualDTO } from '../../application/dtos/merge-gameplay.dto';
import type { MergeTile } from '../../domain/variants/hexa-merge';
import type { ICellVisualMapper, MappedCellVisual } from './ICellVisualMapper';

interface TilePaletteEntry {
  readonly fill: string;
  readonly stroke: string;
  readonly textColor?: string;
}

/**
 * 2D Flat power-of-2 color scale matching Stitch 09d (Hexa Merge).
 */
const MERGE_TILE_PALETTE: Readonly<Record<number, TilePaletteEntry>> = {
  2: { fill: '#64748B', stroke: '#475569' },
  4: { fill: '#0284C7', stroke: '#0369A1' },
  8: { fill: '#059669', stroke: '#047857' },
  16: { fill: '#0D9488', stroke: '#0F766E' },
  32: { fill: '#EA580C', stroke: '#C2410C' },
  64: { fill: '#E11D48', stroke: '#BE123C' },
  128: { fill: '#D97706', stroke: '#B45309' },
  256: { fill: '#C026D3', stroke: '#A21CAF' },
  512: { fill: '#EAB308', stroke: '#CA8A04' },
  1024: { fill: '#7C3AED', stroke: '#6D28D9' },
  2048: { fill: '#0891B2', stroke: '#0E7490' },
};

const FALLBACK_HIGH_VALUE_PALETTE: TilePaletteEntry = {
  fill: '#1E2229',
  stroke: '#0F172A',
};

/**
 * MergeTileVisualMapper (GoF Strategy implementing ICellVisualMapper)
 *
 * Maps domain MergeTile cells into NumericTileVisualDTO payloads for the
 * shared BoardPresenter -> GameBoardView -> NumericTileContentRenderer pipeline.
 */
export class MergeTileVisualMapper
  implements ICellVisualMapper<MergeTile, NumericTileVisualDTO>
{
  public mapValue(value: number): NumericTileVisualDTO {
    const palette = MERGE_TILE_PALETTE[value] ?? FALLBACK_HIGH_VALUE_PALETTE;
    return Object.freeze({
      value,
      fill: palette.fill,
      stroke: palette.stroke,
      textColor: palette.textColor,
    });
  }

  public mapCell(
    content: MergeTile | undefined,
  ): MappedCellVisual<NumericTileVisualDTO> {
    if (content === undefined) {
      return {
        cellState: 'empty',
        visual: undefined,
      };
    }

    return {
      cellState: 'occupied',
      visual: this.mapValue(content.value),
    };
  }
}

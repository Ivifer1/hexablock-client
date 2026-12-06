import type { IPieceSource } from '../../pieces/ipiece-source';
import type { IRandom } from '../../random/irandom';
import type { ICoord } from '../../topology/icoord';
import { DEFAULT_TRAY_SIZE, type LinesPiece } from './hexa-lines-types';

export interface TrayQuotaStage {
  readonly fromTray: number;
  readonly minHardPieces: number;
  readonly minCellsForFiller?: number;
}

export interface QuotaLinesPieceSourceConfig {
  readonly traySize?: number;
  readonly hardMinCells?: number;
  readonly stages?: readonly TrayQuotaStage[];
}

const DEFAULT_HARD_MIN_CELLS = 5;

export const DEFAULT_LINES_QUOTA_STAGES: readonly TrayQuotaStage[] = Object.freeze([
  Object.freeze({ fromTray: 0, minHardPieces: 1, minCellsForFiller: 1 }),
  Object.freeze({ fromTray: 3, minHardPieces: 2, minCellsForFiller: 1 }),
  Object.freeze({ fromTray: 7, minHardPieces: 2, minCellsForFiller: 4 }),
]);

/**
 * QuotaLinesPieceSource<TCoord> (GoF Strategy implementing IPieceSource<LinesPiece<TCoord>>)
 *
 * Generates pieces in deterministic tray-sized batches, guaranteeing an escalating
 * minimum quota of hard pieces per tray as the game progresses. Slot ordering within
 * each tray is shuffled using the injected IRandom so replays stay reproducible (NFR-001).
 */
export class QuotaLinesPieceSource<TCoord extends ICoord>
  implements IPieceSource<LinesPiece<TCoord>>
{
  private readonly catalog: readonly LinesPiece<TCoord>[];
  private readonly hardPool: readonly LinesPiece<TCoord>[];
  private readonly random: IRandom;
  private readonly traySize: number;
  private readonly stages: readonly TrayQuotaStage[];
  private readonly buffer: LinesPiece<TCoord>[] = [];
  private traysGenerated = 0;

  public constructor(
    catalog: readonly LinesPiece<TCoord>[],
    random: IRandom,
    config: QuotaLinesPieceSourceConfig = {},
  ) {
    if (!catalog || catalog.length === 0) {
      throw new Error('QuotaLinesPieceSource requires a non-empty piece catalog.');
    }
    this.catalog = Object.freeze([...catalog]);
    this.random = random;
    this.traySize = Math.max(1, Math.trunc(config.traySize ?? DEFAULT_TRAY_SIZE));
    const hardMinCells = Math.max(1, Math.trunc(config.hardMinCells ?? DEFAULT_HARD_MIN_CELLS));
    const hardCandidates = this.catalog.filter(
      (piece) => piece.relativeCoords.length >= hardMinCells,
    );
    this.hardPool = Object.freeze(hardCandidates.length > 0 ? hardCandidates : [...this.catalog]);

    const rawStages =
      config.stages && config.stages.length > 0 ? config.stages : DEFAULT_LINES_QUOTA_STAGES;
    this.stages = Object.freeze([...rawStages].sort((a, b) => a.fromTray - b.fromTray));
  }

  public hasNext(): boolean {
    return this.catalog.length > 0;
  }

  public next(): LinesPiece<TCoord> {
    if (this.buffer.length === 0) {
      this.enqueueNextTray();
    }
    return this.buffer.shift()!;
  }

  private enqueueNextTray(): void {
    const stage = this.resolveStage(this.traysGenerated);
    const hardQuota = Math.min(this.traySize, Math.max(0, stage.minHardPieces));
    const fillerMinCells = stage.minCellsForFiller ?? 1;
    const fillerPool = this.resolveFillerPool(fillerMinCells);

    const tray: LinesPiece<TCoord>[] = [];
    for (let i = 0; i < hardQuota; i += 1) {
      tray.push(this.pickRandom(this.hardPool));
    }
    for (let i = hardQuota; i < this.traySize; i += 1) {
      tray.push(this.pickRandom(fillerPool));
    }

    this.shuffleInPlace(tray);
    this.buffer.push(...tray);
    this.traysGenerated += 1;
  }

  private resolveStage(trayIndex: number): TrayQuotaStage {
    let active = this.stages[0];
    for (const stage of this.stages) {
      if (trayIndex >= stage.fromTray) {
        active = stage;
      } else {
        break;
      }
    }
    return active;
  }

  private resolveFillerPool(minCells: number): readonly LinesPiece<TCoord>[] {
    if (minCells <= 1) {
      return this.catalog;
    }
    const filtered = this.catalog.filter((piece) => piece.relativeCoords.length >= minCells);
    return filtered.length > 0 ? filtered : this.catalog;
  }

  private pickRandom(pool: readonly LinesPiece<TCoord>[]): LinesPiece<TCoord> {
    return pool[this.random.nextIndex(pool.length)];
  }

  private shuffleInPlace(items: LinesPiece<TCoord>[]): void {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = this.random.nextIndex(i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
  }
}

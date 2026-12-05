import type {
  MergeDespawnedTileDTO,
  MergeTurnTransitionDTO,
} from '../../application/dtos';
import type { ICoord } from '../../domain/topology/icoord';
import type { MergeState } from '../../domain/variants/hexa-merge';
import type { MergeTileVisualMapper } from './MergeTileVisualMapper';

/**
 * MergeTurnTransitionMapper (Adapters Layer - SRP)
 *
 * Translates domain MergeState movement telemetry into immutable
 * MergeTurnTransitionDTO payloads for both forward slides and reverse undo.
 */
export class MergeTurnTransitionMapper {
  private readonly visualMapper: MergeTileVisualMapper;

  public constructor(visualMapper: MergeTileVisualMapper) {
    this.visualMapper = visualMapper;
  }

  public mapForwardSlide<TCoord extends ICoord, TDirection>(
    sequenceId: number,
    state: MergeState<TCoord, TDirection>,
  ): MergeTurnTransitionDTO {
    return Object.freeze({
      sequenceId,
      slides: Object.freeze(
        state.lastMovements.map((movement) => {
          const visual = this.visualMapper.mapValue(movement.value);
          return Object.freeze({
            fromKey: movement.fromKey,
            toKey: movement.toKey,
            value: movement.value,
            fill: visual.fill,
            stroke: visual.stroke,
            textColor: visual.textColor,
            merged: movement.merged,
          });
        }),
      ),
      mergedKeys: state.lastMergedKeys,
      spawnedKey: state.lastSpawnedKey,
      despawnedTile: null,
    });
  }

  public mapReverseUndo<TCoord extends ICoord, TDirection>(
    sequenceId: number,
    stateBeforeUndo: MergeState<TCoord, TDirection>,
  ): MergeTurnTransitionDTO | null {
    const despawnedTile = this.resolveDespawnedTile(stateBeforeUndo);
    if (stateBeforeUndo.lastMovements.length === 0 && !despawnedTile) {
      return null;
    }

    return Object.freeze({
      sequenceId,
      slides: Object.freeze(
        stateBeforeUndo.lastMovements.map((movement) => {
          const visual = this.visualMapper.mapValue(movement.value);
          return Object.freeze({
            fromKey: movement.toKey,
            toKey: movement.fromKey,
            value: movement.value,
            fill: visual.fill,
            stroke: visual.stroke,
            textColor: visual.textColor,
            merged: false,
          });
        }),
      ),
      mergedKeys: Object.freeze([]),
      spawnedKey: null,
      despawnedTile,
    });
  }

  private resolveDespawnedTile<TCoord extends ICoord, TDirection>(
    state: MergeState<TCoord, TDirection>,
  ): MergeDespawnedTileDTO | null {
    if (!state.lastSpawnedKey) {
      return null;
    }
    const entry = state.board
      .getOccupiedCells()
      .find((cell) => cell.coord.key === state.lastSpawnedKey);
    if (!entry) {
      return null;
    }
    const visual = this.visualMapper.mapValue(entry.content.value);
    return Object.freeze({
      coordKey: state.lastSpawnedKey,
      value: entry.content.value,
      fill: visual.fill,
      stroke: visual.stroke,
      textColor: visual.textColor,
    });
  }
}

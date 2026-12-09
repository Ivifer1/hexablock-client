import type { GameEvent } from '../../rules/game-event';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { ResolutionResult } from '../../rules/resolution-result';
import { PiecePlacementValidationService } from '../../services/piece-placement-validation.service';
import type { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import type { ITopology } from '../../topology/itopology';
import { FitPieceGeometryService } from './fit-piece-geometry.service';
import {
  FIT_EVENT_TYPES,
  normalizeFitRotation,
  type FitCell,
  type FitMove,
  type FitPiece,
  type FitPlacedPiece,
  type FitState,
} from './hexa-fit-types';

export interface HexaFitRulesConfig {
  readonly topology: ITopology<HexCoord, HexDirection>;
  readonly placementValidator?: PiecePlacementValidationService<
    FitCell,
    HexCoord,
    HexDirection
  >;
  readonly getElapsedSeconds?: () => number;
}

/**
 * HexaFitRules (GoF Strategy implementing IGameRules)
 *
 * Governs Hexa Fit (FR-008..FR-012):
 * - Validates piece placements via the shared PiecePlacementValidationService.
 * - Supports placing rotated pieces, removing placed pieces, and 60° tray rotations.
 * - Every place, remove, or rotate action increments moveCount (per level-format.md).
 * - Transitions to WON when every cell of the closed figure is covered; never LOST.
 */
export class HexaFitRules
  implements IGameRules<FitCell, FitMove<HexCoord>, FitState<HexCoord, HexDirection>>
{
  private readonly topology: ITopology<HexCoord, HexDirection>;
  private readonly geometry: FitPieceGeometryService;
  private readonly placementValidator: PiecePlacementValidationService<
    FitCell,
    HexCoord,
    HexDirection
  >;
  private readonly getElapsedSeconds?: () => number;

  public constructor(config: HexaFitRulesConfig) {
    this.topology = config.topology;
    this.geometry = new FitPieceGeometryService(config.topology);
    this.placementValidator =
      config.placementValidator ??
      new PiecePlacementValidationService<FitCell, HexCoord, HexDirection>();
    this.getElapsedSeconds = config.getElapsedSeconds;
  }

  public isValidMove(
    state: FitState<HexCoord, HexDirection>,
    move: FitMove<HexCoord>,
  ): boolean {
    if (move.kind === 'place') {
      const piece = this.findTrayPiece(state, move.pieceId);
      if (!piece) {
        return false;
      }
      const targetCoords = this.geometry.getTargetCoords(piece, move.anchor, move.rotationSteps);
      return this.placementValidator.execute(state.board, targetCoords);
    }

    if (move.kind === 'remove') {
      return state.placedPieces.some((placed) => placed.piece.id === move.pieceId);
    }

    return (
      move.steps !== 0 &&
      Number.isInteger(move.steps) &&
      state.trayPieces.some((piece) => piece.id === move.pieceId)
    );
  }

  public applyMove(
    state: FitState<HexCoord, HexDirection>,
    move: FitMove<HexCoord>,
  ): FitState<HexCoord, HexDirection> {
    if (move.kind === 'place') {
      return this.applyPlaceMove(state, move);
    }
    if (move.kind === 'remove') {
      return this.applyRemoveMove(state, move.pieceId);
    }
    return this.applyRotateTrayMove(state, move.pieceId, move.steps);
  }

  public resolve(
    state: FitState<HexCoord, HexDirection>,
  ): ResolutionResult<FitState<HexCoord, HexDirection>> {
    const events: GameEvent[] = [];
    const { telemetry } = state;

    if (telemetry.lastAction === 'place') {
      events.push({
        type: FIT_EVENT_TYPES.PIECE_PLACED,
        payload: {
          pieceId: telemetry.lastPieceId,
          pieceSize: telemetry.lastPieceSize,
          adjacentContacts: telemetry.adjacentContacts,
          previousCoverageRatio: telemetry.previousCoverageRatio,
          currentCoverageRatio: telemetry.currentCoverageRatio,
        },
      });
    } else if (telemetry.lastAction === 'remove') {
      events.push({
        type: FIT_EVENT_TYPES.PIECE_REMOVED,
        payload: { pieceId: telemetry.lastPieceId },
      });
    } else if (telemetry.lastAction === 'rotate-tray') {
      events.push({
        type: FIT_EVENT_TYPES.PIECE_ROTATED,
        payload: { pieceId: telemetry.lastPieceId },
      });
    }

    if (this.isFigureComplete(state)) {
      events.push({
        type: FIT_EVENT_TYPES.FIGURE_COMPLETED,
        payload: {
          levelNumber: state.levelNumber,
          moveCount: state.moveCount,
          elapsedSeconds: state.elapsedSeconds,
        },
      });
    }

    return Object.freeze({
      nextState: state,
      events: Object.freeze(events),
    });
  }

  public evaluateStatus(state: FitState<HexCoord, HexDirection>): GameStatus {
    return this.isFigureComplete(state) ? GameStatus.WON : GameStatus.PLAYING;
  }

  public hasValidMoves(state: FitState<HexCoord, HexDirection>): boolean {
    return !this.isFigureComplete(state);
  }

  private applyPlaceMove(
    state: FitState<HexCoord, HexDirection>,
    move: Extract<FitMove<HexCoord>, { readonly kind: 'place' }>,
  ): FitState<HexCoord, HexDirection> {
    const piece = this.findTrayPiece(state, move.pieceId);
    if (!piece) {
      throw new Error(`Fit piece "${move.pieceId}" is not in the tray.`);
    }

    const effectiveRotation = normalizeFitRotation(move.rotationSteps ?? piece.rotationSteps);
    const placedPieceObj: FitPiece<HexCoord> = Object.freeze({
      ...piece,
      rotationSteps: effectiveRotation,
    });
    const targetCoords = this.geometry.getTargetCoords(placedPieceObj, move.anchor);
    const adjacentContacts = this.countAdjacentContacts(state, targetCoords);
    const cellValue: FitCell = Object.freeze({ pieceId: piece.id, color: piece.color });
    const nextBoard = state.board.setCells(targetCoords.map((coord) => [coord, cellValue]));

    const placedEntry: FitPlacedPiece<HexCoord> = Object.freeze({
      piece: placedPieceObj,
      anchor: move.anchor,
      occupiedCoords: targetCoords,
    });

    const boardSize = Math.max(1, state.board.cellCount);
    return Object.freeze({
      ...state,
      board: nextBoard,
      moveCount: state.moveCount + 1,
      elapsedSeconds: this.resolveElapsedSeconds(state),
      trayPieces: Object.freeze(state.trayPieces.filter((p) => p.id !== piece.id)),
      placedPieces: Object.freeze([...state.placedPieces, placedEntry]),
      telemetry: Object.freeze({
        lastAction: 'place' as const,
        lastPieceId: piece.id,
        lastPieceSize: targetCoords.length,
        adjacentContacts,
        previousCoverageRatio: state.board.occupiedCount / boardSize,
        currentCoverageRatio: nextBoard.occupiedCount / boardSize,
      }),
    });
  }

  private applyRemoveMove(
    state: FitState<HexCoord, HexDirection>,
    pieceId: string,
  ): FitState<HexCoord, HexDirection> {
    const placed = state.placedPieces.find((entry) => entry.piece.id === pieceId);
    if (!placed) {
      throw new Error(`Fit piece "${pieceId}" is not placed on the board.`);
    }

    let nextBoard = state.board;
    for (const coord of placed.occupiedCoords) {
      nextBoard = nextBoard.clearCell(coord);
    }

    const boardSize = Math.max(1, state.board.cellCount);
    return Object.freeze({
      ...state,
      board: nextBoard,
      moveCount: state.moveCount + 1,
      elapsedSeconds: this.resolveElapsedSeconds(state),
      trayPieces: Object.freeze([...state.trayPieces, placed.piece]),
      placedPieces: Object.freeze(state.placedPieces.filter((entry) => entry.piece.id !== pieceId)),
      telemetry: Object.freeze({
        lastAction: 'remove' as const,
        lastPieceId: pieceId,
        lastPieceSize: placed.occupiedCoords.length,
        adjacentContacts: 0,
        previousCoverageRatio: state.board.occupiedCount / boardSize,
        currentCoverageRatio: nextBoard.occupiedCount / boardSize,
      }),
    });
  }

  private applyRotateTrayMove(
    state: FitState<HexCoord, HexDirection>,
    pieceId: string,
    steps: number,
  ): FitState<HexCoord, HexDirection> {
    const nextTray = state.trayPieces.map((piece) =>
      piece.id === pieceId
        ? Object.freeze({
            ...piece,
            rotationSteps: normalizeFitRotation(piece.rotationSteps + steps),
          })
        : piece,
    );

    const coverageRatio = state.board.occupiedCount / Math.max(1, state.board.cellCount);
    return Object.freeze({
      ...state,
      moveCount: state.moveCount + 1,
      elapsedSeconds: this.resolveElapsedSeconds(state),
      trayPieces: Object.freeze(nextTray),
      telemetry: Object.freeze({
        lastAction: 'rotate-tray' as const,
        lastPieceId: pieceId,
        lastPieceSize: 0,
        adjacentContacts: 0,
        previousCoverageRatio: coverageRatio,
        currentCoverageRatio: coverageRatio,
      }),
    });
  }

  private countAdjacentContacts(
    state: FitState<HexCoord, HexDirection>,
    targetCoords: readonly HexCoord[],
  ): number {
    const ownKeys = new Set(targetCoords.map((coord) => coord.key));
    let contacts = 0;
    for (const coord of targetCoords) {
      for (const neighbor of this.topology.getNeighbors(coord)) {
        if (!ownKeys.has(neighbor.key) && state.board.hasCell(neighbor) && state.board.isOccupied(neighbor)) {
          contacts += 1;
        }
      }
    }
    return contacts;
  }

  private findTrayPiece(
    state: FitState<HexCoord, HexDirection>,
    pieceId: string,
  ): FitPiece<HexCoord> | undefined {
    return state.trayPieces.find((piece) => piece.id === pieceId);
  }

  private isFigureComplete(state: FitState<HexCoord, HexDirection>): boolean {
    return (
      state.trayPieces.length === 0 &&
      state.board.cellCount > 0 &&
      state.board.occupiedCount === state.board.cellCount
    );
  }

  private resolveElapsedSeconds(state: FitState<HexCoord, HexDirection>): number {
    if (!this.getElapsedSeconds) {
      return state.elapsedSeconds;
    }
    const measured = Math.max(0, Math.floor(this.getElapsedSeconds()));
    return Math.max(state.elapsedSeconds, measured);
  }
}

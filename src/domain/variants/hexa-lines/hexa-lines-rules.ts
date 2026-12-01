import { takeBatch, type IPieceSource } from '../../pieces/ipiece-source';
import type { GameEvent } from '../../rules/game-event';
import { GameStatus } from '../../rules/game-status';
import type { IGameRules } from '../../rules/igame-rules';
import type { ResolutionResult } from '../../rules/resolution-result';
import { PiecePlacementValidationService } from '../../services/piece-placement-validation.service';
import type { ICoord } from '../../topology/icoord';
import { CompletedLinesDetectorService } from './completed-lines-detector.service';
import {
  DEFAULT_TRAY_SIZE,
  LINES_EVENT_TYPES,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from './hexa-lines-types';
import type { ILinesGeometryStrategy } from './ilines-geometry.strategy';

export interface LinesRulesConfig<TCoord extends ICoord, TDirection> {
  readonly geometry: ILinesGeometryStrategy<TCoord, TDirection>;
  readonly pieceSource: IPieceSource<LinesPiece<TCoord>>;
  readonly traySize?: number;
  readonly placementValidator?: PiecePlacementValidationService<
    HexaLinesColor,
    TCoord,
    TDirection
  >;
  readonly linesDetector?: CompletedLinesDetectorService<
    HexaLinesColor,
    TCoord,
    TDirection
  >;
}

/**
 * LinesRules<TCoord, TDirection> (GoF Strategy implementing IGameRules)
 *
 * Geometry-agnostic rules for Lines variants (Hexagon, Triangle, Square):
 * - Validates placement via PiecePlacementValidationService + ILinesGeometryStrategy.
 * - Clears all completed lines simultaneously and tracks consecutive-turn streak.
 * - Refills the 3-piece tray once all slots are used.
 * - Ends the session (LOST) when no remaining tray piece fits anywhere on the board.
 */
export class LinesRules<TCoord extends ICoord, TDirection>
  implements
    IGameRules<HexaLinesColor, LinesMove<TCoord>, LinesState<TCoord, TDirection>>
{
  private readonly geometry: ILinesGeometryStrategy<TCoord, TDirection>;
  private readonly pieceSource: IPieceSource<LinesPiece<TCoord>>;
  private readonly traySize: number;
  private readonly placementValidator: PiecePlacementValidationService<
    HexaLinesColor,
    TCoord,
    TDirection
  >;
  private readonly linesDetector: CompletedLinesDetectorService<
    HexaLinesColor,
    TCoord,
    TDirection
  >;

  public constructor(config: LinesRulesConfig<TCoord, TDirection>) {
    this.geometry = config.geometry;
    this.pieceSource = config.pieceSource;
    this.traySize = config.traySize ?? DEFAULT_TRAY_SIZE;
    this.placementValidator =
      config.placementValidator ??
      new PiecePlacementValidationService<HexaLinesColor, TCoord, TDirection>();
    this.linesDetector =
      config.linesDetector ??
      new CompletedLinesDetectorService<HexaLinesColor, TCoord, TDirection>(
        config.geometry,
      );
  }

  public isValidMove(
    state: LinesState<TCoord, TDirection>,
    move: LinesMove<TCoord>,
  ): boolean {
    const piece = this.getTrayPiece(state, move.trayIndex);
    if (!piece) {
      return false;
    }
    const rotated = this.applyRotations(piece.relativeCoords, move.rotationSteps ?? 0);
    const targetCoords = this.geometry.translatePiece(move.anchor, rotated);
    return this.placementValidator.execute(state.board, targetCoords);
  }

  public applyMove(
    state: LinesState<TCoord, TDirection>,
    move: LinesMove<TCoord>,
  ): LinesState<TCoord, TDirection> {
    const piece = this.getTrayPiece(state, move.trayIndex);
    if (!piece) {
      throw new Error(`No piece available at tray index ${move.trayIndex}`);
    }

    const rotated = this.applyRotations(piece.relativeCoords, move.rotationSteps ?? 0);
    const targetCoords = this.geometry.translatePiece(move.anchor, rotated);
    const entries: [TCoord, HexaLinesColor][] = targetCoords.map((coord) => [
      coord,
      piece.color,
    ]);
    const nextBoard = state.board.setCells(entries);
    const nextTray = state.tray.map((item, idx) => (idx === move.trayIndex ? null : item));

    return Object.freeze({
      ...state,
      board: nextBoard,
      tray: Object.freeze(nextTray),
      moveCount: state.moveCount + 1,
      lastPlacedCellCount: piece.relativeCoords.length,
    });
  }

  public resolve(
    state: LinesState<TCoord, TDirection>,
  ): ResolutionResult<LinesState<TCoord, TDirection>> {
    const detected = this.linesDetector.execute(state.board);
    const events: GameEvent[] = [];
    let nextBoard = state.board;

    for (const coord of detected.coordsToClear) {
      nextBoard = nextBoard.clearCell(coord);
    }

    const nextStreak = detected.completedLineCount > 0 ? state.streak + 1 : 0;
    if (detected.completedLineCount > 0) {
      events.push(
        Object.freeze({
          type: LINES_EVENT_TYPES.LINES_CLEARED,
          payload: Object.freeze({
            linesCleared: detected.completedLineCount,
            cellsCleared: detected.coordsToClear.length,
            clearedKeys: Object.freeze(detected.coordsToClear.map((c) => c.key)),
            streak: nextStreak,
          }),
        }),
      );
    }

    const nextTray = this.refillTrayIfEmpty(state.tray, events);
    const nextState = Object.freeze({
      ...state,
      board: nextBoard,
      tray: nextTray,
      streak: nextStreak,
    });

    return Object.freeze({
      nextState,
      events: Object.freeze(events),
    });
  }

  public evaluateStatus(state: LinesState<TCoord, TDirection>): GameStatus {
    return this.hasValidMoves(state) ? GameStatus.PLAYING : GameStatus.LOST;
  }

  public hasValidMoves(state: LinesState<TCoord, TDirection>): boolean {
    const remainingPieces = state.tray.filter(
      (piece): piece is LinesPiece<TCoord> => piece !== null,
    );
    if (remainingPieces.length === 0) {
      return false;
    }

    const allCoords = state.board.shape.allCoords();
    return remainingPieces.some((piece) => this.pieceFitsAnywhere(state, piece, allCoords));
  }

  private getTrayPiece(
    state: LinesState<TCoord, TDirection>,
    trayIndex: number,
  ): LinesPiece<TCoord> | null {
    if (!Number.isInteger(trayIndex) || trayIndex < 0 || trayIndex >= state.tray.length) {
      return null;
    }
    return state.tray[trayIndex] ?? null;
  }

  private refillTrayIfEmpty(
    tray: readonly (LinesPiece<TCoord> | null)[],
    events: GameEvent[],
  ): readonly (LinesPiece<TCoord> | null)[] {
    const isEmpty = tray.every((slot) => slot === null);
    if (!isEmpty || !this.pieceSource.hasNext()) {
      return tray;
    }

    const batch = takeBatch(this.pieceSource, this.traySize);
    events.push(
      Object.freeze({
        type: LINES_EVENT_TYPES.TRAY_REFILLED,
        payload: Object.freeze({ count: batch.length }),
      }),
    );
    return batch;
  }

  private applyRotations(
    coords: readonly TCoord[],
    steps: number,
  ): readonly TCoord[] {
    const normalized = Math.max(0, Math.floor(steps)) % 6;
    let current = coords;
    for (let i = 0; i < normalized; i += 1) {
      current = this.geometry.rotatePiece(current);
    }
    return current;
  }

  private pieceFitsAnywhere(
    state: LinesState<TCoord, TDirection>,
    piece: LinesPiece<TCoord>,
    anchors: readonly TCoord[],
  ): boolean {
    return anchors.some((anchor) => {
      const targetCoords = this.geometry.translatePiece(anchor, piece.relativeCoords);
      return this.placementValidator.execute(state.board, targetCoords);
    });
  }
}

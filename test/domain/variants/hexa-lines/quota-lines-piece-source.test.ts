import { GameEngine } from '../../../../src/domain/engine/game-engine';
import { takeBatch } from '../../../../src/domain/pieces/ipiece-source';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import type { HexCoord } from '../../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../../src/domain/topology/hex-direction';
import {
  HEX_LINES_PIECE_CATALOG,
  HexaLinesVariantFactory,
  QuotaLinesPieceSource,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from '../../../../src/domain/variants/hexa-lines';

describe('Hexa Lines difficulty — expanded catalog and QuotaLinesPieceSource', () => {
  it('should_build_expanded_25_piece_hex_catalog_with_all_pieces_between_1_and_5_cells', () => {
    expect(HEX_LINES_PIECE_CATALOG).toHaveLength(25);

    const uniqueIds = new Set(HEX_LINES_PIECE_CATALOG.map((p) => p.id));
    expect(uniqueIds.size).toBe(25);

    const hardPieces = HEX_LINES_PIECE_CATALOG.filter((p) => p.relativeCoords.length === 5);
    expect(hardPieces.length).toBeGreaterThanOrEqual(10);

    for (const piece of HEX_LINES_PIECE_CATALOG) {
      expect(piece.relativeCoords.length).toBeGreaterThanOrEqual(1);
      expect(piece.relativeCoords.length).toBeLessThanOrEqual(5);
    }
  });

  it('should_enforce_escalating_hard_piece_quota_per_tray_deterministically_when_using_quota_source', () => {
    const source = new QuotaLinesPieceSource(HEX_LINES_PIECE_CATALOG, new SeededRandom(42));

    // Trays 1..3: at least 1 hard (5-cell) piece per 3-piece tray
    for (let tray = 0; tray < 3; tray += 1) {
      const batch = takeBatch(source, 3);
      const hardCount = batch.filter((p) => p.relativeCoords.length >= 5).length;
      expect(hardCount).toBeGreaterThanOrEqual(1);
    }

    // Trays 4..7: at least 2 hard (5-cell) pieces per 3-piece tray
    for (let tray = 3; tray < 7; tray += 1) {
      const batch = takeBatch(source, 3);
      const hardCount = batch.filter((p) => p.relativeCoords.length >= 5).length;
      expect(hardCount).toBeGreaterThanOrEqual(2);
    }

    // Trays 8..10: at least 2 hard (5-cell) pieces and every piece has >= 4 cells
    for (let tray = 7; tray < 10; tray += 1) {
      const batch = takeBatch(source, 3);
      const hardCount = batch.filter((p) => p.relativeCoords.length >= 5).length;
      expect(hardCount).toBeGreaterThanOrEqual(2);
      for (const piece of batch) {
        expect(piece.relativeCoords.length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('should_produce_identical_tray_sequence_for_same_seed_in_quota_lines_piece_source', () => {
    const sourceA = new QuotaLinesPieceSource(HEX_LINES_PIECE_CATALOG, new SeededRandom(99));
    const sourceB = new QuotaLinesPieceSource(HEX_LINES_PIECE_CATALOG, new SeededRandom(99));

    const idsA = takeBatch(sourceA, 30).map((p) => p.id);
    const idsB = takeBatch(sourceB, 30).map((p) => p.id);

    expect(idsA).toEqual(idsB);
  });

  it('should_wire_quota_piece_source_in_hexa_lines_variant_factory_without_changing_engine', () => {
    const factory = new HexaLinesVariantFactory();
    const random = new SeededRandom(7);
    const pieceSource = factory.createPieceSource(random);

    expect(pieceSource).toBeInstanceOf(QuotaLinesPieceSource);

    const engine = new GameEngine<
      HexaLinesColor,
      LinesMove<HexCoord>,
      LinesState<HexCoord, HexDirection>
    >({
      rules: factory.createRules(random, pieceSource),
      scoring: factory.createScoringPolicy(),
      random,
      undoLimit: factory.createUndoLimit(),
    });

    const initialState = factory.createInitialState(pieceSource);
    engine.start(initialState);

    const trayPieces = engine
      .getState()
      .tray.filter((p): p is LinesPiece<HexCoord> => p !== null);
    expect(trayPieces).toHaveLength(3);
    expect(trayPieces.some((p) => p.relativeCoords.length >= 5)).toBe(true);
  });
});

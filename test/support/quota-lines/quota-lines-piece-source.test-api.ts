import { expect } from '@jest/globals';
import { GameEngine } from '../../../src/domain/engine/game-engine';
import { takeBatch } from '../../../src/domain/pieces/ipiece-source';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import type { HexCoord } from '../../../src/domain/topology/hex-coord';
import type { HexDirection } from '../../../src/domain/topology/hex-direction';
import {
  HexaLinesVariantFactory,
  QuotaLinesPieceSource,
  type HexaLinesColor,
  type LinesMove,
  type LinesPiece,
  type LinesState,
} from '../../../src/domain/variants/hexa-lines';
import { QuotaLinesPieceSourceMother as Mother } from './quota-lines-piece-source.mother';

type CatalogSummary = {
  readonly count: number;
  readonly uniqueIds: number;
  readonly hardPieces: number;
  readonly footprintSizes: readonly number[];
};

/** Testing API for Lines catalog constraints, tray quotas and factory composition. */
export class QuotaLinesPieceSourceTestAPI {
  private catalog: readonly LinesPiece<HexCoord>[] = [];
  private catalogSummary?: CatalogSummary;
  private batches: readonly (readonly LinesPiece<HexCoord>[])[] = [];
  private sameSeedMatches = false;
  private factoryPrepared = false;
  private factorySourceIsQuotaBased = false;
  private initialTray: readonly LinesPiece<HexCoord>[] = [];

  private constructor() {}

  public static create(): QuotaLinesPieceSourceTestAPI {
    return new QuotaLinesPieceSourceTestAPI();
  }

  public givenTheExpandedLinesCatalog(): this {
    this.catalog = Mother.catalog();
    return this;
  }

  public givenAnIncreasingDifficultyRun(): this {
    this.catalog = Mother.catalog();
    return this;
  }

  public givenTwoSourcesWithTheSameRandomSeed(): this {
    this.catalog = Mother.catalog();
    return this;
  }

  public givenTheLinesVariantFactory(): this {
    this.factoryPrepared = true;
    return this;
  }

  public whenCheckingCatalogConstraints(): this {
    this.catalogSummary = {
      count: this.catalog.length,
      uniqueIds: new Set(this.catalog.map((piece) => piece.id)).size,
      hardPieces: this.catalog.filter((piece) => piece.relativeCoords.length === 5).length,
      footprintSizes: this.catalog.map((piece) => piece.relativeCoords.length),
    };
    return this;
  }

  public whenDrawingTenTraysAcrossDifficultyStages(): this {
    const source = new QuotaLinesPieceSource(
      this.catalog,
      new SeededRandom(Mother.QUOTA_SEED),
    );
    this.batches = Array.from({ length: 10 }, () => takeBatch(source, 3));
    return this;
  }

  public whenDrawingTheSameTraySequenceTwice(): this {
    const sourceA = new QuotaLinesPieceSource(
      this.catalog,
      new SeededRandom(Mother.REPEATABILITY_SEED),
    );
    const sourceB = new QuotaLinesPieceSource(
      this.catalog,
      new SeededRandom(Mother.REPEATABILITY_SEED),
    );
    const firstSequence = takeBatch(sourceA, 30).map((piece) => piece.id);
    const secondSequence = takeBatch(sourceB, 30).map((piece) => piece.id);
    this.sameSeedMatches = firstSequence.join('|') === secondSequence.join('|');
    return this;
  }

  public whenStartingANewLinesGame(): this {
    if (!this.factoryPrepared) {
      throw new Error('The Lines variant factory must be prepared first.');
    }

    const factory = new HexaLinesVariantFactory();
    const random = new SeededRandom(Mother.FACTORY_SEED);
    const source = factory.createPieceSource(random);
    this.factorySourceIsQuotaBased = source instanceof QuotaLinesPieceSource;

    const engine = new GameEngine<
      HexaLinesColor,
      LinesMove<HexCoord>,
      LinesState<HexCoord, HexDirection>
    >({
      rules: factory.createRules(random, source),
      scoring: factory.createScoringPolicy(),
      random,
      undoLimit: factory.createUndoLimit(),
    });
    engine.start(factory.createInitialState(source));
    this.initialTray = engine
      .getState()
      .tray.filter((piece): piece is LinesPiece<HexCoord> => piece !== null);
    return this;
  }

  public thenTheCatalogContainsTwentyFiveUniquePiecesOfOneToFiveCells(): this {
    expect(this.catalogSummary?.count).toBe(25);
    expect(this.catalogSummary?.uniqueIds).toBe(25);
    expect(this.catalogSummary?.hardPieces).toBeGreaterThanOrEqual(10);
    for (const size of this.catalogSummary?.footprintSizes ?? []) {
      expect(size).toBeGreaterThanOrEqual(1);
      expect(size).toBeLessThanOrEqual(5);
    }
    return this;
  }

  public thenTheTrayQuotasIncreaseWithDifficulty(): this {
    for (const batch of this.batches.slice(0, 3)) {
      expect(this.hardPieceCount(batch)).toBeGreaterThanOrEqual(1);
    }
    for (const batch of this.batches.slice(3, 7)) {
      expect(this.hardPieceCount(batch)).toBeGreaterThanOrEqual(2);
    }
    for (const batch of this.batches.slice(7, 10)) {
      expect(this.hardPieceCount(batch)).toBeGreaterThanOrEqual(2);
      for (const piece of batch) {
        expect(piece.relativeCoords.length).toBeGreaterThanOrEqual(4);
      }
    }
    return this;
  }

  public thenTheTraySequenceIsRepeatable(): this {
    expect(this.sameSeedMatches).toBe(true);
    return this;
  }

  public thenTheFactoryStartsWithAQuotaBasedTray(): this {
    expect(this.factorySourceIsQuotaBased).toBe(true);
    expect(this.initialTray).toHaveLength(3);
    expect(this.initialTray.some((piece) => piece.relativeCoords.length >= 5)).toBe(true);
    return this;
  }

  private hardPieceCount(batch: readonly LinesPiece<HexCoord>[]): number {
    return batch.filter((piece) => piece.relativeCoords.length >= 5).length;
  }
}

import { GameEngine, type MoveOutcome } from '../../../../src/domain/engine';
import { SeededRandom } from '../../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../../src/domain/rules/game-status';
import {
  createHexaRelicScoringPolicy,
  detectBestRelicPattern,
  HEXA_RELIC_EVENT_TYPES,
  HexaRelicRules,
  HexaRelicVariantFactory,
  MAX_EQUIPPED_RELICS,
  RELIC_POWERUP_IDS,
  type DetectedPattern,
  type HexaRelicCell,
  type HexaRelicMove,
  type HexaRelicState,
  type RelicPatternKey,
} from '../../../../src/domain/variants/hexa-relic';
import { RelicMother } from './relic.mother';

type Engine = GameEngine<HexaRelicCell, HexaRelicMove, HexaRelicState>;

export class RelicTestAPI {
  private engine!: Engine;
  private seed = 123;
  private before!: HexaRelicState;
  private outcome?: MoveOutcome<HexaRelicState>;
  private pattern?: DetectedPattern | null;
  private selectedPattern?: RelicPatternKey;
  private keptIds: readonly string[] = [];

  public static create(): RelicTestAPI { return new RelicTestAPI(); }
  public givenSessionSeed(seed: number): this { this.seed = seed; return this; }
  public givenStartedSession(seed: number): this {
    this.engine = new HexaRelicVariantFactory().createSession(seed).engine;
    this.before = this.engine.getState();
    return this;
  }
  public givenFirstTilePlaced(): this {
    this.givenStartedSession(123);
    this.arrange(RelicMother.firstPlacement());
    this.before = this.engine.getState();
    return this;
  }
  public givenTwoDistantTilesPlaced(): this {
    this.givenFirstTilePlaced();
    this.arrange(RelicMother.distantSecondPlacement());
    this.before = this.engine.getState();
    this.keptIds = this.before.hand.slice(2).map((tile) => tile.id);
    return this;
  }
  public givenSeededTriangleReady(): this {
    this.givenStartedSession(77);
    this.arrange(RelicMother.paint(0));
    this.arrange(RelicMother.paint(1));
    this.placeTriangle();
    return this;
  }
  public givenExactTriangleReady(options: { readonly roundScore?: number; readonly handsRemaining?: number } = {}): this {
    const random = new SeededRandom(77);
    this.engine = new GameEngine({
      rules: new HexaRelicRules(random), scoring: createHexaRelicScoringPolicy(), random,
    });
    this.engine.start(RelicMother.exactTriangleState(options.roundScore ?? 0, options.handsRemaining ?? 3));
    this.placeTriangle();
    return this;
  }
  public givenShopAfterDoubledTriangle(): this {
    this.givenStartedSession(77);
    this.arrange(RelicMother.paint(0));
    this.arrange(RelicMother.paint(1));
    this.arrange(RelicMother.doubleHand());
    this.placeTriangle();
    this.arrange(RelicMother.playHand());
    if (this.engine.getState().phase !== 'SHOP') {
      throw new Error('Expected SHOP phase after doubled triangle arrangement');
    }
    this.before = this.engine.getState();
    return this;
  }
  public givenOpenedPatternPack(): this {
    this.givenShopAfterDoubledTriangle();
    this.arrange({ type: 'OPEN_PACK', packIndex: 0 });
    const option = this.engine.getState().shop?.openedPack?.options[0];
    if (option?.kind !== 'PATTERN_UPGRADE') {
      throw new Error('Expected PATTERN_UPGRADE option in opened pattern pack');
    }
    this.selectedPattern = option.targetKey as RelicPatternKey;
    if (this.engine.getState().patternLevels[this.selectedPattern] !== 1) {
      throw new Error('Expected pattern level 1 before upgrade');
    }
    this.before = this.engine.getState();
    return this;
  }
  public givenPatternUpgradeChosen(): this {
    this.givenOpenedPatternPack();
    this.arrange({ type: 'PICK_PACK_OPTION', optionIndex: 0 });
    this.before = this.engine.getState();
    return this;
  }
  public whenStarting(): this {
    this.engine = new HexaRelicVariantFactory().createSession(this.seed).engine;
    return this;
  }
  public whenPlayingHand(): this { return this.act(RelicMother.playHand()); }
  public whenPlacingFirstTile(): this { return this.act(RelicMother.firstPlacement()); }
  public whenPlacingSecondDistantTile(): this { return this.act(RelicMother.distantSecondPlacement()); }
  public whenPaintingFirstTile(): this { return this.act(RelicMother.paint(0)); }
  public whenDetectingPattern(): this {
    this.pattern = detectBestRelicPattern(this.engine.getState().board);
    return this;
  }
  public whenOpeningPatternPack(): this { return this.act({ type: 'OPEN_PACK', packIndex: 0 }); }
  public whenChoosingFirstPatternUpgrade(): this { return this.act({ type: 'PICK_PACK_OPTION', optionIndex: 0 }); }
  public whenSellingGeometer(): this { return this.act({ type: 'SELL_RELIC', slotIndex: 0 }); }

  public thenSessionStartsEmptyWithEightUnmodifiedTiles(): this {
    const state = this.engine.getState();
    expect(state.phase).toBe('PLAYING');
    expect(state.hand).toHaveLength(8);
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    expect(state.hand.every((tile) => tile.modifier === null)).toBe(true);
    return this;
  }
  public thenEmptyPlayIsRejectedWithoutChanges(): this {
    expect(this.outcome?.success).toBe(false);
    expect(this.engine.getState()).toEqual(this.before);
    expect(this.outcome?.events).toEqual([]);
    return this;
  }
  public thenFirstTileIsPlacedWithoutConsumingHand(): this {
    return this.thenTileIsPlacedAt('0,0', 0);
  }
  public thenSecondTileIsPlacedWithoutConsumingHand(): this {
    return this.thenTileIsPlacedAt('2,-1', 1);
  }
  public thenOnlyFirstTileIsPaintedAndOneChargeIsSpent(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.hand[0]).toEqual({ ...this.before.hand[0], modifier: 'wild' });
    expect(state.hand.slice(1)).toEqual(this.before.hand.slice(1));
    expect(state.powerUps.getCount(RELIC_POWERUP_IDS.WILD_PAINT)).toBe(1);
    expect(this.before.powerUps.getCount(RELIC_POWERUP_IDS.WILD_PAINT)).toBe(2);
    return this;
  }
  public thenFallbackIsOneHighTile(): this {
    expect(this.pattern?.key).toBe('high_tile');
    expect(this.pattern?.coords).toHaveLength(1);
    return this;
  }
  public thenPatternIsTriangle(): this { expect(this.pattern?.key).toBe('triangle'); return this; }
  public thenOnlyPlayedTilesAreConsumed(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.roundScore).toBeGreaterThan(0);
    expect(state.hand).toHaveLength(6);
    expect(state.hand.map((tile) => tile.id)).toEqual(this.keptIds);
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    return this;
  }
  public thenSeededTriangleTriggersGeometer(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.roundScore).toBeGreaterThan(200);
    expect(state.lastHand?.triggeredRelicIds).toContain('tri_geom');
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    return this;
  }
  public thenTriangleEarnsExactly279Points(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.roundScore).toBe(279);
    expect(state.lastHand).toMatchObject({
      patternKey: 'triangle', patternLevel: 1, baseChips: 58, baseMult: 3,
      finalChips: 93, finalMult: 3, totalPoints: 279, triggeredRelicIds: ['tri_geom'],
    });
    expect(state.phase).toBe('PLAYING');
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    return this;
  }
  public thenThresholdClearsRoundAndRewardsFourCoins(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.roundScore).toBe(550);
    expect(state.score).toBe(279);
    expect(this.outcome?.events.some((e) => e.type === HEXA_RELIC_EVENT_TYPES.HAND_PLAYED)).toBe(true);
    expect(this.outcome?.events.some((e) => e.type === HEXA_RELIC_EVENT_TYPES.ROUND_CLEARED)).toBe(true);
    expect(state.handsRemaining).toBe(1);
    expect(state.phase).toBe('SHOP');
    expect(state.status).toBe(GameStatus.PLAYING);
    expect(state.shop?.lastRewardCoins).toBe(4);
    expect(state.coins).toBe(7);
    return this;
  }
  public thenOnePointBelowThresholdKeepsPlaying(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.roundScore).toBe(549);
    expect(state.phase).toBe('PLAYING');
    expect(state.coins).toBe(3);
    expect(state.shop).toBeNull();
    return this;
  }
  public thenPatternPackCostsFiveCoinsAndOffersThreeChoices(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.coins).toBe(this.before.coins - 5);
    expect(state.shop?.openedPack?.options).toHaveLength(3);
    expect(state.phase).toBe('SHOP');
    return this;
  }
  public thenSelectedPatternLevelsUpWithoutAnotherCharge(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.patternLevels[this.selectedPattern!]).toBe(2);
    expect(state.shop?.openedPack).toBeNull();
    expect(state.coins).toBe(this.before.coins);
    expect(state.phase).toBe('SHOP');
    return this;
  }
  public thenGeometerSaleAddsThreeCoinsAndFreesSlot(): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    expect(state.coins).toBe(this.before.coins + 3);
    expect(state.equippedRelicIds).toEqual(this.before.equippedRelicIds.slice(1));
    expect(state.equippedRelicIds).not.toContain('tri_geom');
    expect(state.equippedRelicIds.length).toBeLessThanOrEqual(MAX_EQUIPPED_RELICS);
    return this;
  }
  private thenTileIsPlacedAt(key: string, handIndex: number): this {
    expect(this.outcome?.success).toBe(true);
    const state = this.engine.getState();
    const placed = state.board.getOccupiedCells().find((cell) => cell.coord.key === key)?.content;
    expect(placed?.pendingTile).toEqual(this.before.hand[handIndex]);
    expect(placed?.handIndex).toBe(handIndex);
    expect(state.hand).toEqual(this.before.hand);
    return this;
  }
  private placeTriangle(): void {
    for (const move of RelicMother.trianglePlacements()) this.arrange(move);
    this.before = this.engine.getState();
  }
  private arrange(move: HexaRelicMove): void {
    if (!this.engine.applyMove(move).success) {
      throw new Error(`Failed to arrange Relic move: ${move.type}`);
    }
  }
  private act(move: HexaRelicMove): this { this.outcome = this.engine.applyMove(move); return this; }
}

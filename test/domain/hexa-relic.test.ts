import { PowerUpInventory } from '../../src/domain/powerups';
import { HexCoord } from '../../src/domain/topology/hex-coord';
import {
  buildBlindForStage,
  detectBestRelicPattern,
  HexaRelicVariantFactory,
  MAX_EQUIPPED_RELICS,
  RELIC_POWERUP_IDS,
} from '../../src/domain/variants/hexa-relic';

describe('Hexa Relic Roguelike Domain & Generic Power-Ups', () => {
  it('should_track_charges_immutably_in_generic_powerup_inventory', () => {
    const inv = PowerUpInventory.create({ bomb: 2, hammer: 1 });
    expect(inv.getCount('bomb')).toBe(2);
    expect(inv.has('hammer')).toBe(true);

    const afterConsume = inv.consume('hammer');
    expect(afterConsume.has('hammer')).toBe(false);
    expect(inv.has('hammer')).toBe(true);

    const afterAdd = afterConsume.add('bomb', 3);
    expect(afterAdd.getCount('bomb')).toBe(5);
  });

  it('should_scale_targets_aggressively_and_configure_radical_bosses', () => {
    const r1 = buildBlindForStage(0);
    const boss1 = buildBlindForStage(2);
    const boss2 = buildBlindForStage(5);
    const boss3 = buildBlindForStage(8);

    expect(r1.targetScore).toBeGreaterThanOrEqual(450);
    expect(boss1.isBoss).toBe(true);
    expect(boss1.frozenCoords.length).toBeGreaterThanOrEqual(10);
    expect(boss2.maxHands).toBe(1);
    expect(boss3.hideHandColors).toBe(true);
    expect(boss2.targetScore).toBeGreaterThan(boss1.targetScore * 1.8);
  });

  it('should_start_with_an_empty_board_and_fallback_to_largest_group_or_high_tile', () => {
    const factory = new HexaRelicVariantFactory();
    const { engine } = factory.createSession(123);
    const state = engine.getState();

    expect(state.phase).toBe('PLAYING');
    expect(state.hand).toHaveLength(6);
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    expect(state.hand.every((t) => t.modifier === null)).toBe(true);

    expect(engine.applyMove({ type: 'PLAY_HAND' }).success).toBe(false);

    expect(
      engine.applyMove({ type: 'PLACE_TILE', handIndex: 0, coord: new HexCoord(0, 0) })
        .success,
    ).toBe(true);
    expect(
      engine.applyMove({ type: 'PLACE_TILE', handIndex: 1, coord: new HexCoord(2, -1) })
        .success,
    ).toBe(true);

    const fallback = detectBestRelicPattern(engine.getState().board);
    expect(fallback?.key).toBe('high_tile');
    expect(fallback?.coords).toHaveLength(1);
    expect(engine.applyMove({ type: 'PLAY_HAND' }).success).toBe(true);
    expect(engine.getState().roundScore).toBeGreaterThan(0);
  });

  it('should_score_a_valid_geometric_pattern_and_trigger_relics_via_game_engine', () => {
    const factory = new HexaRelicVariantFactory();
    const { engine } = factory.createSession(77);

    expect(
      engine.applyMove({
        type: 'USE_POWERUP',
        powerUpId: RELIC_POWERUP_IDS.WILD_PAINT,
        handIndex: 0,
      }).success,
    ).toBe(true);
    expect(
      engine.applyMove({
        type: 'USE_POWERUP',
        powerUpId: RELIC_POWERUP_IDS.WILD_PAINT,
        handIndex: 1,
      }).success,
    ).toBe(true);

    engine.applyMove({ type: 'PLACE_TILE', handIndex: 0, coord: new HexCoord(0, 0) });
    engine.applyMove({ type: 'PLACE_TILE', handIndex: 1, coord: new HexCoord(1, 0) });
    engine.applyMove({ type: 'PLACE_TILE', handIndex: 2, coord: new HexCoord(0, 1) });

    const pattern = detectBestRelicPattern(engine.getState().board);
    expect(pattern?.key).toBe('triangle');

    const outcome = engine.applyMove({ type: 'PLAY_HAND' });
    expect(outcome.success).toBe(true);
    const after = engine.getState();
    expect(after.roundScore).toBeGreaterThan(200);
    expect(after.lastHand?.triggeredRelicIds).toContain('tri_geom');
    expect(after.board.getOccupiedCells()).toHaveLength(0);
  });

  it('should_allow_selling_and_swapping_relics_in_shop_after_clearing_a_round', () => {
    const factory = new HexaRelicVariantFactory();
    const { engine } = factory.createSession(77);

    // Beat Round 1 (450+ pts) with a doubled Triad
    engine.applyMove({
      type: 'USE_POWERUP',
      powerUpId: RELIC_POWERUP_IDS.WILD_PAINT,
      handIndex: 0,
    });
    engine.applyMove({
      type: 'USE_POWERUP',
      powerUpId: RELIC_POWERUP_IDS.WILD_PAINT,
      handIndex: 1,
    });
    engine.applyMove({
      type: 'USE_POWERUP',
      powerUpId: RELIC_POWERUP_IDS.DOUBLE_HAND,
    });
    engine.applyMove({ type: 'PLACE_TILE', handIndex: 0, coord: new HexCoord(0, 0) });
    engine.applyMove({ type: 'PLACE_TILE', handIndex: 1, coord: new HexCoord(1, 0) });
    engine.applyMove({ type: 'PLACE_TILE', handIndex: 2, coord: new HexCoord(0, 1) });
    engine.applyMove({ type: 'PLAY_HAND' });

    expect(engine.getState().phase).toBe('SHOP');

    // Find an affordable offer to test SWAP_RELIC (or sell relic to verify refund)
    const shop = engine.getState().shop!;
    const affordableIdx = shop.relicOffers.findIndex(
      (o) => engine.getState().coins + 3 >= o.price,
    );
    if (affordableIdx !== -1) {
      const offerId = shop.relicOffers[affordableIdx].relicId;
      const swapOutcome = engine.applyMove({
        type: 'SWAP_RELIC',
        offerIndex: affordableIdx,
        replaceSlotIndex: 0,
      });
      expect(swapOutcome.success).toBe(true);
      expect(engine.getState().equippedRelicIds[0]).toBe(offerId);
      expect(engine.getState().equippedRelicIds.length).toBeLessThanOrEqual(
        MAX_EQUIPPED_RELICS,
      );
    }

    const coinsBeforeSell = engine.getState().coins;
    const countBeforeSell = engine.getState().equippedRelicIds.length;
    expect(engine.applyMove({ type: 'SELL_RELIC', slotIndex: 0 }).success).toBe(true);
    expect(engine.getState().equippedRelicIds.length).toBe(countBeforeSell - 1);
    expect(engine.getState().coins).toBeGreaterThan(coinsBeforeSell);
  });
});

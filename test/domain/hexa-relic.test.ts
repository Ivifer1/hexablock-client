import { PowerUpInventory } from '../../src/domain/powerups';
import { HexCoord } from '../../src/domain/topology/hex-coord';
import {
  buildBlindForStage,
  buildBoardShapeForLevel,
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

  it('should_scale_targets_aggressively_and_change_board_shape_per_level', () => {
    const r1 = buildBlindForStage(0);
    const r1Level2 = buildBlindForStage(3);
    const boss1 = buildBlindForStage(2, 0);
    const boss2 = buildBlindForStage(5, 1);
    const boss3 = buildBlindForStage(8, 2);

    expect(r1.targetScore).toBeGreaterThanOrEqual(380);
    expect(r1Level2.targetScore).toBeGreaterThan(r1.targetScore * 1.8);
    expect(boss1.isBoss).toBe(true);
    expect(boss1.frozenCoords.length).toBeGreaterThanOrEqual(4);
    expect(boss2.maxHands).toBe(1);
    expect(boss3.hideHandColors).toBe(true);

    const shape0 = buildBoardShapeForLevel(0);
    const shape1 = buildBoardShapeForLevel(1);
    const shape2 = buildBoardShapeForLevel(2);
    expect(shape0.cellCount).toBe(19);
    expect(shape1.cellCount).toBe(21);
    expect(shape2.cellCount).toBe(23);
  });

  it('should_start_with_an_empty_board_and_preserve_unplayed_hand_tiles', () => {
    const factory = new HexaRelicVariantFactory();
    const { engine } = factory.createSession(123);
    const state = engine.getState();

    expect(state.phase).toBe('PLAYING');
    expect(state.hand).toHaveLength(8);
    expect(state.board.getOccupiedCells()).toHaveLength(0);
    expect(state.hand.every((t) => t.modifier === null)).toBe(true);

    const keptTileIds = state.hand.slice(2).map((t) => t.id);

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
    // Played tiles (0..1) are consumed and NOT refilled; remaining 6 tiles stay in hand
    expect(engine.getState().hand).toHaveLength(6);
    expect(engine.getState().hand.map((t) => t.id)).toEqual(keptTileIds);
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

    // Open Celestial Booster Pack (index 0) and pick option 0 to level up a pattern!
    expect(engine.applyMove({ type: 'OPEN_PACK', packIndex: 0 }).success).toBe(true);
    expect(engine.getState().shop?.openedPack?.options).toHaveLength(3);
    const chosenKey = engine.getState().shop!.openedPack!.options[0].targetKey as keyof ReturnType<typeof engine.getState>['patternLevels'];
    expect(engine.applyMove({ type: 'PICK_PACK_OPTION', optionIndex: 0 }).success).toBe(true);
    expect(engine.getState().shop?.openedPack).toBeNull();
    expect(engine.getState().patternLevels[chosenKey]).toBe(2);

    const coinsBeforeSell = engine.getState().coins;
    const countBeforeSell = engine.getState().equippedRelicIds.length;
    expect(engine.applyMove({ type: 'SELL_RELIC', slotIndex: 0 }).success).toBe(true);
    expect(engine.getState().equippedRelicIds.length).toBe(countBeforeSell - 1);
    expect(engine.getState().coins).toBeGreaterThan(coinsBeforeSell);
    expect(engine.getState().equippedRelicIds.length).toBeLessThanOrEqual(
      MAX_EQUIPPED_RELICS,
    );
  });
});

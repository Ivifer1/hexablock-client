import { HexCoord } from '../../../../src/domain/topology/hex-coord';
import {
  HexaRelicVariantFactory,
  RELIC_POWERUP_IDS,
  type HexaRelicMove,
  type HexaRelicState,
} from '../../../../src/domain/variants/hexa-relic';

/** Fresh example data only; scoring, transitions and shop generation stay in the real rules. */
export class RelicMother {
  public static firstPlacement(): HexaRelicMove {
    return { type: 'PLACE_TILE', handIndex: 0, coord: new HexCoord(0, 0) };
  }
  public static distantSecondPlacement(): HexaRelicMove {
    return { type: 'PLACE_TILE', handIndex: 1, coord: new HexCoord(2, -1) };
  }
  public static trianglePlacements(): readonly HexaRelicMove[] {
    return [
      this.firstPlacement(),
      { type: 'PLACE_TILE', handIndex: 1, coord: new HexCoord(1, 0) },
      { type: 'PLACE_TILE', handIndex: 2, coord: new HexCoord(0, 1) },
    ];
  }
  public static paint(handIndex: number): HexaRelicMove {
    return { type: 'USE_POWERUP', powerUpId: RELIC_POWERUP_IDS.WILD_PAINT, handIndex };
  }
  public static doubleHand(): HexaRelicMove {
    return { type: 'USE_POWERUP', powerUpId: RELIC_POWERUP_IDS.DOUBLE_HAND };
  }
  public static playHand(): HexaRelicMove { return { type: 'PLAY_HAND' }; }
  public static exactTriangleState(previousScore = 0, handsRemaining = 3): HexaRelicState {
    const { initialState } = new HexaRelicVariantFactory().createSession(77);
    return Object.freeze({
      ...initialState,
      roundScore: previousScore,
      handsRemaining,
      hand: Object.freeze(initialState.hand.map((tile, index) => index < 3
        ? Object.freeze({ ...tile, color: 'cyan' as const, value: 10, modifier: null })
        : tile)),
    });
  }
}

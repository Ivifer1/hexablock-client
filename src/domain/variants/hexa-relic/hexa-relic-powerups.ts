import type { IPowerUp, PowerUpResult, PowerUpTarget } from '../../powerups';
import type { IRandom } from '../../random/irandom';
import type { HexCoord } from '../../topology/hex-coord';
import {
  HEXA_RELIC_EVENT_TYPES,
  RELIC_TILE_COLORS,
  type HexaRelicCell,
  type HexaRelicState,
  type RelicTile,
} from './hexa-relic-types';

export const RELIC_POWERUP_IDS = {
  WILD_PAINT: 'wild_paint',
  DOUBLE_HAND: 'double_hand',
  FROST_BREAKER: 'frost_breaker',
  SHUFFLE_HAND: 'shuffle_hand',
} as const;

function isHandIndexPlaced(state: HexaRelicState, handIndex: number): boolean {
  return state.board
    .getOccupiedCells()
    .some((entry) => entry.content.handIndex === handIndex);
}

export class WildPaintPowerUp
  implements IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>
{
  public readonly id = RELIC_POWERUP_IDS.WILD_PAINT;
  public readonly nameKey = 'relic.powerup.wild_paint';
  public readonly descriptionKey = 'relic.powerup.wild_paint.desc';

  public canActivate(state: HexaRelicState, target?: PowerUpTarget<HexCoord>): boolean {
    if (state.phase !== 'PLAYING' || !state.powerUps.has(this.id)) return false;
    const idx = target?.slotIndex;
    if (idx === undefined || idx < 0 || idx >= state.hand.length) return false;
    return !isHandIndexPlaced(state, idx) && state.hand[idx]?.modifier !== 'wild';
  }

  public activate(
    state: HexaRelicState,
    target?: PowerUpTarget<HexCoord>,
  ): PowerUpResult<HexaRelicState> {
    const idx = target?.slotIndex ?? -1;
    const nextHand = state.hand.map((tile, i) =>
      i === idx ? Object.freeze({ ...tile, modifier: 'wild' as const }) : tile,
    );
    const nextState: HexaRelicState = Object.freeze({
      ...state,
      hand: Object.freeze(nextHand),
      powerUps: state.powerUps.consume(this.id),
    });
    return {
      nextState,
      events: [{ type: HEXA_RELIC_EVENT_TYPES.POWERUP_USED, payload: { id: this.id } }],
    };
  }
}

export class DoubleHandPowerUp
  implements IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>
{
  public readonly id = RELIC_POWERUP_IDS.DOUBLE_HAND;
  public readonly nameKey = 'relic.powerup.double_hand';
  public readonly descriptionKey = 'relic.powerup.double_hand.desc';

  public canActivate(state: HexaRelicState): boolean {
    return (
      state.phase === 'PLAYING' &&
      state.powerUps.has(this.id) &&
      !state.doubleNextHand
    );
  }

  public activate(state: HexaRelicState): PowerUpResult<HexaRelicState> {
    const nextState: HexaRelicState = Object.freeze({
      ...state,
      doubleNextHand: true,
      powerUps: state.powerUps.consume(this.id),
    });
    return {
      nextState,
      events: [{ type: HEXA_RELIC_EVENT_TYPES.POWERUP_USED, payload: { id: this.id } }],
    };
  }
}

export class FrostBreakerPowerUp
  implements IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>
{
  public readonly id = RELIC_POWERUP_IDS.FROST_BREAKER;
  public readonly nameKey = 'relic.powerup.frost_breaker';
  public readonly descriptionKey = 'relic.powerup.frost_breaker.desc';

  public canActivate(state: HexaRelicState, target?: PowerUpTarget<HexCoord>): boolean {
    if (state.phase !== 'PLAYING' || !state.powerUps.has(this.id) || !target?.coord) {
      return false;
    }
    const cell = state.board.getCell(target.coord);
    return Boolean(cell?.frozen);
  }

  public activate(
    state: HexaRelicState,
    target?: PowerUpTarget<HexCoord>,
  ): PowerUpResult<HexaRelicState> {
    const coord = target!.coord!;
    const nextBoard = state.board.clearCell(coord);
    const nextState: HexaRelicState = Object.freeze({
      ...state,
      board: nextBoard,
      powerUps: state.powerUps.consume(this.id),
    });
    return {
      nextState,
      events: [{ type: HEXA_RELIC_EVENT_TYPES.POWERUP_USED, payload: { id: this.id } }],
    };
  }
}

export class ShuffleHandPowerUp
  implements IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>
{
  public readonly id = RELIC_POWERUP_IDS.SHUFFLE_HAND;
  public readonly nameKey = 'relic.powerup.shuffle_hand';
  public readonly descriptionKey = 'relic.powerup.shuffle_hand.desc';

  public constructor(private readonly random: IRandom) {}

  public canActivate(state: HexaRelicState): boolean {
    return state.phase === 'PLAYING' && state.powerUps.has(this.id);
  }

  public activate(state: HexaRelicState): PowerUpResult<HexaRelicState> {
    let seq = state.tileSequence;
    const nextHand: RelicTile[] = state.hand.map((tile, idx) => {
      if (isHandIndexPlaced(state, idx)) return tile;
      seq += 1;
      const color = RELIC_TILE_COLORS[this.random.nextInt(0, 3)];
      const values = [10, 15, 20, 25];
      const value = values[this.random.nextInt(0, values.length - 1)];
      return Object.freeze({
        id: `tile-${seq}`,
        color,
        value,
        modifier: tile.modifier,
      });
    });
    const nextState: HexaRelicState = Object.freeze({
      ...state,
      hand: Object.freeze(nextHand),
      tileSequence: seq,
      powerUps: state.powerUps.consume(this.id),
    });
    return {
      nextState,
      events: [{ type: HEXA_RELIC_EVENT_TYPES.POWERUP_USED, payload: { id: this.id } }],
    };
  }
}

export function createRelicPowerUpRegistry(
  random: IRandom,
): ReadonlyMap<string, IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>> {
  const list: IPowerUp<HexaRelicCell, HexaRelicState, HexCoord>[] = [
    new WildPaintPowerUp(),
    new DoubleHandPowerUp(),
    new FrostBreakerPowerUp(),
    new ShuffleHandPowerUp(random),
  ];
  return new Map(list.map((pu) => [pu.id, pu]));
}

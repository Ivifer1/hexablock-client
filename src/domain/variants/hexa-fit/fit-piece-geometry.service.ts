import { HexCoord } from '../../topology/hex-coord';
import type { HexDirection } from '../../topology/hex-direction';
import type { ITopology } from '../../topology/itopology';
import { normalizeFitRotation, type FitPiece } from './hexa-fit-types';

/**
 * FitPieceGeometryService (Domain Service)
 *
 * Pure hexagonal piece rotation and translation service delegating 60° rotations
 * to the injected ITopology strategy so Hexa Fit never duplicates grid math.
 */
export class FitPieceGeometryService {
  private readonly topology: ITopology<HexCoord, HexDirection>;

  public constructor(topology: ITopology<HexCoord, HexDirection>) {
    this.topology = topology;
  }

  public getRotatedRelativeCoords(
    piece: FitPiece<HexCoord>,
    overrideRotationSteps?: number,
  ): readonly HexCoord[] {
    const steps = normalizeFitRotation(overrideRotationSteps ?? piece.rotationSteps);
    if (steps === 0) {
      return piece.baseCoords;
    }
    return Object.freeze(piece.baseCoords.map((coord) => this.topology.rotate(coord, steps)));
  }

  public getTargetCoords(
    piece: FitPiece<HexCoord>,
    anchor: HexCoord,
    overrideRotationSteps?: number,
  ): readonly HexCoord[] {
    const rotated = this.getRotatedRelativeCoords(piece, overrideRotationSteps);
    return Object.freeze(rotated.map((offset) => anchor.add(offset)));
  }
}

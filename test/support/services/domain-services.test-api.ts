import { expect } from '@jest/globals';
import { DomainServicesTestAPI as LegacyAPI } from '../../_support/services/domain-services-test-api';
import { DomainServicesMother } from './domain-services.mother';

type PlacementScenario =
  | 'hex-valid'
  | 'hex-empty'
  | 'hex-duplicate'
  | 'hex-outside'
  | 'hex-overlap'
  | 'triangle-valid'
  | 'triangle-overlap';

type Coordinate = [number, number];
type PlacementInput = readonly [readonly Coordinate[], readonly Coordinate[]];

/** Testing API for shared turn execution and geometry-independent placement services. */
export class DomainServicesTestAPI {
  private readonly api = LegacyAPI.create();
  private placement: PlacementScenario = 'hex-valid';
  private comboScenarioPrepared = false;

  private constructor() {}

  public static create(): DomainServicesTestAPI {
    return new DomainServicesTestAPI();
  }

  public givenAComboReadyTurn(): this {
    this.comboScenarioPrepared = true;
    return this;
  }

  public givenAHexFootprintInsideEmptyCells(): this {
    this.placement = 'hex-valid';
    return this;
  }

  public givenAnEmptyHexFootprint(): this {
    this.placement = 'hex-empty';
    return this;
  }

  public givenADuplicatedHexCell(): this {
    this.placement = 'hex-duplicate';
    return this;
  }

  public givenAHexCellOutsideTheBoard(): this {
    this.placement = 'hex-outside';
    return this;
  }

  public givenAHexFootprintOverlappingAnOccupiedCell(): this {
    this.placement = 'hex-overlap';
    return this;
  }

  public givenATriangularFootprintInsideTheBoard(): this {
    this.placement = 'triangle-valid';
    return this;
  }

  public givenATriangularFootprintOverlappingAnOccupiedCell(): this {
    this.placement = 'triangle-overlap';
    return this;
  }

  public whenExecutingTheComboWinningTurn(): this {
    if (!this.comboScenarioPrepared) {
      throw new Error('A combo-ready turn must be prepared first.');
    }
    this.api.whenExecutingComboWinningTurn();
    return this;
  }

  public whenValidatingThePlacement(): this {
    const placementMothers: Record<PlacementScenario, () => PlacementInput> = {
      'hex-valid': DomainServicesMother.validHexFootprint,
      'hex-empty': DomainServicesMother.emptyHexFootprint,
      'hex-duplicate': DomainServicesMother.duplicateHexCell,
      'hex-outside': DomainServicesMother.outOfBoundsHexCell,
      'hex-overlap': DomainServicesMother.overlappingHexCell,
      'triangle-valid': DomainServicesMother.validTriangularFootprint,
      'triangle-overlap': DomainServicesMother.overlappingTriangularCell,
    };
    const [targets, occupied] = placementMothers[this.placement]();

    if (this.placement.startsWith('triangle')) {
      this.api.whenValidatingTrianglePlacement(targets, occupied);
    } else {
      this.api.whenValidatingHexPlacement(targets, occupied);
    }
    return this;
  }

  public thenTheTurnContainsExpectedScoreEventsAndStatus(): this {
    expect(this.api.turnPointsEarned).toBe(60);
    expect(this.api.turnFinalScore).toBe(70);
    expect(this.api.turnFinalStatus).toBe(LegacyAPI.statuses().WON);
    expect(this.api.turnEventTypes).toEqual(['COMBO_TRIGGERED']);
    return this;
  }

  public thenThePlacementIsAccepted(): this {
    expect(this.api.isPlacementValid).toBe(true);
    return this;
  }

  public thenThePlacementIsRejected(): this {
    expect(this.api.isPlacementValid).toBe(false);
    return this;
  }
}

import {
  buildBlindForStage, buildBoardShapeForLevel, type RelicBlindConfig,
} from '../../../../src/domain/variants/hexa-relic';

export class RelicConfigTestAPI {
  private round!: { readonly stage: number; readonly boss: number | undefined };
  private blind!: RelicBlindConfig;
  private shapeIndex = 0;
  private cellCount = 0;
  public static create(): RelicConfigTestAPI { return new RelicConfigTestAPI(); }
  public givenRound(round: { readonly stage: number; readonly boss: number | undefined }): this {
    this.round = round;
    return this;
  }
  public givenShapeIndex(index: number): this { this.shapeIndex = index; return this; }
  public whenBuildingBlind(): this { this.blind = buildBlindForStage(this.round.stage, this.round.boss); return this; }
  public whenBuildingShape(): this { this.cellCount = buildBoardShapeForLevel(this.shapeIndex).cellCount; return this; }
  public thenTargetIs(expected: number): this { expect(this.blind.targetScore).toBe(expected); return this; }
  public thenGlacialBossFreezesFourNamedCells(): this {
    expect(this.blind.isBoss).toBe(true);
    expect(this.blind.frozenCoords).toEqual([
      { q: 0, r: 0 }, { q: 1, r: -1 }, { q: -1, r: 1 }, { q: 0, r: 1 },
    ]);
    return this;
  }
  public thenOnlyOneHandIsAllowed(): this { expect(this.blind.maxHands).toBe(1); return this; }
  public thenHandColorsAreHidden(): this { expect(this.blind.hideHandColors).toBe(true); return this; }
  public thenShapeHasCells(expected: number): this { expect(this.cellCount).toBe(expected); return this; }
}

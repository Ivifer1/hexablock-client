import { GameModeRegistry } from '../../../../src/adapters/GameModeRegistry';
import type { GameModeDescriptor } from '../../../../src/application/modes';
import { GameModeRegistryMother } from './game-mode-registry.mother';

export class GameModeRegistryTestAPI {
  private registry!: GameModeRegistry;
  private prepared?: GameModeDescriptor;
  private id = 'unknown-mode';
  private found?: GameModeDescriptor;
  private all: readonly GameModeDescriptor[] = [];
  private error?: unknown;
  public static create(): GameModeRegistryTestAPI { return new GameModeRegistryTestAPI(); }
  public givenRegisteredLines(): this {
    this.registry = new GameModeRegistry([GameModeRegistryMother.lines()]);
    this.id = 'hexa-lines';
    this.prepared = GameModeRegistryMother.lines();
    return this;
  }
  public givenNoModes(): this { this.registry = new GameModeRegistry(); return this; }
  public givenLinesThenMerge(): this {
    this.registry = new GameModeRegistry([GameModeRegistryMother.lines(), GameModeRegistryMother.merge()]);
    return this;
  }
  public givenFifthModeToRegister(): this {
    this.givenRegisteredLines();
    this.prepared = GameModeRegistryMother.fifth();
    return this;
  }
  public givenEntryKind(entryKind: 'DIRECT' | 'LEVELS'): this {
    const descriptor = GameModeRegistryMother.entry(entryKind);
    this.registry = new GameModeRegistry([descriptor]);
    this.id = descriptor.id;
    return this;
  }
  public whenFindingMode(): this { this.found = this.registry.findById(this.id); return this; }
  public whenListingModes(): this { this.all = this.registry.findAll(); return this; }
  public whenRegisteringMode(): this {
    try { this.registry.register(this.prepared!); } catch (error) { this.error = error; }
    this.all = this.registry.findAll();
    return this;
  }
  public thenLinesDescriptorIsReturned(): this { expect(this.found).toEqual(GameModeRegistryMother.lines()); return this; }
  public thenUnknownModeIsAbsent(): this { expect(this.found).toBeUndefined(); return this; }
  public thenDuplicateIsRejected(): this {
    expect(this.error).toBeInstanceOf(Error);
    expect((this.error as Error).message).toBe('A game mode with id "hexa-lines" is already registered.');
    expect(this.all).toEqual([GameModeRegistryMother.lines()]);
    return this;
  }
  public thenRegistrationOrderIsPreserved(): this {
    expect(this.all).toEqual([GameModeRegistryMother.lines(), GameModeRegistryMother.merge()]);
    return this;
  }
  public thenFifthModeIsAvailable(): this {
    expect(this.error).toBeUndefined();
    expect(this.all).toContainEqual(GameModeRegistryMother.fifth());
    return this;
  }
  public thenEntryKindIs(entryKind: 'DIRECT' | 'LEVELS'): this { expect(this.found?.entryKind).toBe(entryKind); return this; }
}

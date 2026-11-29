import type { IClockPort } from '../../../src/application/ports/IClockPort';
import type { IErrorReporterPort } from '../../../src/application/ports/IErrorReporterPort';
import type { IGameSessionStore } from '../../../src/application/ports/IGameSessionStore';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort';
import type { OperationName } from '../../../src/application/value-objects/operation-name';
import type { VariantId } from '../../../src/application/value-objects/variant-id';

export interface LoggedEntry {
  readonly level: 'info' | 'error';
  readonly operation: string;
  readonly message: string;
}

export interface ReportedError {
  readonly operation: string;
  readonly message: string;
}

/**
 * InMemoryLogger (Layer 3 In-Memory Double)
 */
export class InMemoryLogger implements ILoggerPort {
  private readonly entries: LoggedEntry[] = [];

  public info(operation: OperationName, message: string): void {
    this.entries.push(Object.freeze({ level: 'info', operation: operation.value, message }));
  }

  public error(operation: OperationName, message: string): void {
    this.entries.push(Object.freeze({ level: 'error', operation: operation.value, message }));
  }

  public get allEntries(): readonly LoggedEntry[] {
    return this.entries;
  }
}

/**
 * FakeClock (Layer 3 Deterministic Clock Double)
 */
export class FakeClock implements IClockPort {
  private readonly readings: number[];
  private cursor = 0;

  public constructor(readings: readonly number[]) {
    this.readings = [...readings];
  }

  public nowMillis(): number {
    if (this.cursor >= this.readings.length) {
      return this.readings[this.readings.length - 1] ?? 0;
    }
    const value = this.readings[this.cursor];
    this.cursor += 1;
    return value;
  }
}

/**
 * InMemoryErrorReporter (Layer 3 In-Memory Double)
 */
export class InMemoryErrorReporter implements IErrorReporterPort {
  private readonly reports: ReportedError[] = [];

  public report(operation: OperationName, message: string): void {
    this.reports.push(Object.freeze({ operation: operation.value, message }));
  }

  public get allReports(): readonly ReportedError[] {
    return this.reports;
  }
}

/**
 * InMemorySessionStore (Layer 3 In-Memory Double)
 */
export class InMemorySessionStore<TState> implements IGameSessionStore<TState> {
  private readonly snapshots = new Map<string, TState>();
  private writes = 0;

  public async saveSnapshot(variantId: VariantId, state: TState): Promise<void> {
    this.writes += 1;
    this.snapshots.set(variantId.value, state);
  }

  public getSnapshot(variantId: VariantId): TState | undefined {
    return this.snapshots.get(variantId.value);
  }

  public get saveCount(): number {
    return this.writes;
  }
}

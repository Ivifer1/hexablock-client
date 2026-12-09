import type { ILoggerPort } from '../../application/ports';

export interface StructuredLogEntry {
  readonly level: 'info' | 'error';
  readonly operation: string;
  readonly message: string;
}

export type StructuredLogSink = (entry: StructuredLogEntry) => void;

const DEFAULT_MAX_ENTRIES = 200;

/**
 * StructuredLoggerAdapter (Adapters Layer — ILoggerPort)
 *
 * Lightweight structured logger storing recent entries in a bounded ring buffer
 * and forwarding them to an optional sink callback (no direct console calls).
 */
export class StructuredLoggerAdapter implements ILoggerPort {
  private readonly entries: StructuredLogEntry[] = [];
  private readonly maxEntries: number;
  private readonly sink?: StructuredLogSink;

  public constructor(maxEntries: number = DEFAULT_MAX_ENTRIES, sink?: StructuredLogSink) {
    this.maxEntries = Math.max(1, maxEntries);
    this.sink = sink;
  }

  public info(operation: string, message: string): void {
    this.record({ level: 'info', operation, message });
  }

  public error(operation: string, message: string): void {
    this.record({ level: 'error', operation, message });
  }

  public getEntries(): readonly StructuredLogEntry[] {
    return Object.freeze([...this.entries]);
  }

  private record(entry: StructuredLogEntry): void {
    if (this.entries.length >= this.maxEntries) {
      this.entries.shift();
    }
    this.entries.push(entry);
    this.sink?.(entry);
  }
}

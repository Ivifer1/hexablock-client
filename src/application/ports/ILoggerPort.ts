import type { OperationName } from '../value-objects/operation-name';

/**
 * ILoggerPort (Application Output Port - DIP)
 *
 * Intent-based structured logging port replacing direct console calls
 * inside inner Clean Architecture layers.
 */
export interface ILoggerPort {
  info(operation: OperationName, message: string): void;
  error(operation: OperationName, message: string): void;
}

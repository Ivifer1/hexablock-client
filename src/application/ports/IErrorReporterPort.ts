import type { OperationName } from '../value-objects/operation-name';

/**
 * IErrorReporterPort (Application Output Port - DIP)
 *
 * Intent-based error reporting boundary for cross-cutting AOP error handling.
 */
export interface IErrorReporterPort {
  report(operation: OperationName, message: string): void;
}

/**
 * ILoggerPort (Application Output Port - DIP)
 *
 * Intent-based structured logging port replacing direct console calls
 * inside inner Clean Architecture layers.
 */
export interface ILoggerPort {
  info(operation: string, message: string): void;
  error(operation: string, message: string): void;
}

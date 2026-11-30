import type { SupportedLocale } from '../../application/ports';
import { DEFAULT_LOCALES } from '../i18n/settingsTranslations';

/**
 * Formats integer scores/counts using the locale's configured thousands separator.
 */
export function formatOutcomeNumber(value: number, locale: SupportedLocale): string {
  const descriptor = DEFAULT_LOCALES.find((entry) => entry.code === locale);
  const separator = descriptor?.thousandsSeparator ?? ' ';
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  return `${sign}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator)}`;
}

/**
 * Formats elapsed match seconds into a verbose duration (e.g. "1 min 32 s").
 */
export function formatElapsedSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  if (minutes === 0) {
    return `${seconds} s`;
  }
  return `${minutes} min ${seconds} s`;
}

/**
 * Formats elapsed match seconds into a compact duration (e.g. "12m 40s").
 */
export function formatCompactDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
}

import type { ITextCatalog, SupportedLocale } from '../../application/ports';
import type { HomeProgressDTO, I18nKeyDTO } from '../../application/dtos';
import { DEFAULT_LOCALES } from '../i18n/settingsTranslations';

export type HomeProgressFormatter = (
  progress: HomeProgressDTO,
  textCatalog: ITextCatalog,
  locale: SupportedLocale,
) => string | null;

export type HomeProgressFormatterMap = Readonly<Record<string, HomeProgressFormatter>>;

function resolveNumberLocale(locale: SupportedLocale): string {
  const descriptor = DEFAULT_LOCALES.find((entry) => entry.code === locale);
  return descriptor?.numberLocale ?? locale;
}

export function formatHomeNumber(value: number, locale: SupportedLocale): string {
  return value.toLocaleString(resolveNumberLocale(locale));
}

export const DEFAULT_HOME_PROGRESS_FORMATTERS: HomeProgressFormatterMap = {
  LEVELS: (progress, textCatalog, locale) => {
    const p = progress as { readonly completed?: unknown; readonly total?: unknown };
    if (typeof p.completed !== 'number' || typeof p.total !== 'number') return null;
    return textCatalog.resolve(
      {
        key: 'common.levels_progress',
        parameters: { done: p.completed, total: p.total },
      },
      locale,
    );
  },
  BEST: (progress, textCatalog, locale) => {
    const p = progress as { readonly value?: unknown };
    if (typeof p.value !== 'number') return null;
    const numberLocale = resolveNumberLocale(locale);
    return textCatalog.resolve(
      {
        key: 'common.best_value',
        parameters: { value: p.value.toLocaleString(numberLocale) },
      },
      locale,
    );
  },
  ERROR: () => null,
  LOADING: () => '…',
  NONE: (_progress, textCatalog, locale) =>
    textCatalog.resolve('common.best_none', locale),
  CUSTOM: (progress, textCatalog, locale) => {
    const p = progress as { readonly label?: I18nKeyDTO };
    if (!p.label) return null;
    return textCatalog.resolve(p.label, locale);
  },
};

export function formatHomeProgress(
  progress: HomeProgressDTO,
  textCatalog: ITextCatalog,
  locale: SupportedLocale,
  customFormatters?: HomeProgressFormatterMap,
): string | null {
  if (
    customFormatters &&
    Object.prototype.hasOwnProperty.call(customFormatters, progress.kind)
  ) {
    const customFormatter = customFormatters[progress.kind];
    if (customFormatter) {
      return customFormatter(progress, textCatalog, locale);
    }
  }

  if (Object.prototype.hasOwnProperty.call(DEFAULT_HOME_PROGRESS_FORMATTERS, progress.kind)) {
    const defaultFormatter = DEFAULT_HOME_PROGRESS_FORMATTERS[progress.kind];
    return defaultFormatter(progress, textCatalog, locale);
  }

  const extensible = progress as { readonly label?: I18nKeyDTO };
  if (extensible.label) {
    return textCatalog.resolve(extensible.label, locale);
  }

  return textCatalog.resolve('common.best_none', locale);
}

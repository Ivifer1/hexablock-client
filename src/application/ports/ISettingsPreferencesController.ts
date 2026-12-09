import type { LocaleCode } from '../dtos/settings.dto';

export interface ISettingsPreferencesController {
  setMusicEnabled(enabled: boolean): void;
  setSfxEnabled(enabled: boolean): void;
  selectLocale(code: LocaleCode): void;
  setDarkMode(enabled: boolean): void;
}

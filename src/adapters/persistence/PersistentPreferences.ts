import type { GameId, LocaleCode } from '../../application/dtos';
import type {
  AudioSettingsSnapshot,
  IAudioSettingsPreference,
  IHomeSelectionPreference,
  IKeyValueStoragePort,
  ILocalePreference,
  IThemePreference,
  PreferenceSaveResult,
  ThemeMode,
} from '../../application/ports';

const AUDIO_KEY = 'hexablock:pref:audio';
const LOCALE_KEY = 'hexablock:pref:locale';
const THEME_KEY = 'hexablock:pref:theme';
const HOME_SELECTION_KEY = 'hexablock:pref:home_selection';

export class PersistentAudioSettingsPreference implements IAudioSettingsPreference {
  private snapshot: AudioSettingsSnapshot;

  public constructor(
    private readonly storage: IKeyValueStoragePort,
    initial: AudioSettingsSnapshot = { musicEnabled: true, sfxEnabled: true },
  ) {
    this.snapshot = { ...initial };
  }

  public async hydrate(): Promise<AudioSettingsSnapshot> {
    const raw = await this.storage.getItem(AUDIO_KEY);
    if (!raw) return this.load();
    try {
      const parsed = JSON.parse(raw) as Partial<AudioSettingsSnapshot>;
      if (typeof parsed.musicEnabled === 'boolean' && typeof parsed.sfxEnabled === 'boolean') {
        this.snapshot = {
          musicEnabled: parsed.musicEnabled,
          sfxEnabled: parsed.sfxEnabled,
        };
      }
    } catch {
      // Ignore malformed stored payload.
    }
    return this.load();
  }

  public load(): AudioSettingsSnapshot {
    return { ...this.snapshot };
  }

  public save(settings: AudioSettingsSnapshot): PreferenceSaveResult {
    this.snapshot = { ...settings };
    void this.storage.setItem(AUDIO_KEY, JSON.stringify(this.snapshot));
    return { ok: true };
  }
}

export class PersistentLocalePreference implements ILocalePreference {
  private current: LocaleCode | null = null;

  public constructor(private readonly storage: IKeyValueStoragePort) {}

  public async hydrate(): Promise<LocaleCode | null> {
    const raw = await this.storage.getItem(LOCALE_KEY);
    if (raw && raw.trim().length > 0) {
      this.current = raw;
    }
    return this.current;
  }

  public load(): LocaleCode | null {
    return this.current;
  }

  public save(locale: LocaleCode): PreferenceSaveResult {
    this.current = locale;
    void this.storage.setItem(LOCALE_KEY, locale);
    return { ok: true };
  }
}

export class PersistentThemePreference implements IThemePreference {
  private current: ThemeMode | null = null;

  public constructor(private readonly storage: IKeyValueStoragePort) {}

  public async hydrate(): Promise<ThemeMode | null> {
    const raw = await this.storage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark') {
      this.current = raw;
    }
    return this.current;
  }

  public load(): ThemeMode | null {
    return this.current;
  }

  public save(mode: ThemeMode): void {
    this.current = mode;
    void this.storage.setItem(THEME_KEY, mode);
  }
}

export class PersistentHomeSelectionPreference implements IHomeSelectionPreference {
  private selectedModeId: GameId | null = null;

  public constructor(private readonly storage: IKeyValueStoragePort) {}

  public async hydrate(): Promise<GameId | null> {
    const raw = await this.storage.getItem(HOME_SELECTION_KEY);
    if (raw && raw.trim().length > 0) {
      this.selectedModeId = raw;
    }
    return this.selectedModeId;
  }

  public load(): GameId | null {
    return this.selectedModeId;
  }

  public save(modeId: GameId): void {
    this.selectedModeId = modeId;
    void this.storage.setItem(HOME_SELECTION_KEY, modeId);
  }
}

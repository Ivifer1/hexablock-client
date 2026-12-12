import {
  HybridProgressRepository,
  InMemoryKeyValueStorage,
  LocalProgressRepository,
  SessionScopedKeyValueStorage,
  PersistentAudioSettingsPreference,
  PersistentHomeSelectionPreference,
  PersistentLocalePreference,
  PersistentThemePreference,
} from '../../src/adapters/persistence';
import type { IProgressRepository } from '../../src/application/ports';
import { GameProgress } from '../../src/domain/progress';
import { CompositionRoot } from '../../src/infrastructure/CompositionRoot';
import { DEFAULT_HOME_MODE_REGISTRATIONS } from '../../src/infrastructure/homeModeRegistrations';

describe('Local persistence adapters', () => {
  it('should_persist_and_reload_progress_monotonically_when_storage_survives_restart', async () => {
    // Arrange
    const storage = new InMemoryKeyValueStorage();
    const repo1 = new LocalProgressRepository(storage);
    const initial = GameProgress.initial('fit')
      .withHighScore(420)
      .withCompletedLevel(1, 3)
      .withCompletedLevel(2, 2);

    // Act
    await repo1.save(initial);
    // Attempt a lower score and lower stars for level 1, higher stars for level 2
    const regressed = GameProgress.initial('fit')
      .withHighScore(100)
      .withCompletedLevel(1, 1)
      .withCompletedLevel(2, 3);
    await repo1.save(regressed);

    // Simulate app restart with a fresh repository instance on the same storage
    const repo2 = new LocalProgressRepository(storage);
    const reloaded = await repo2.findByVariant('fit');

    // Assert
    expect(reloaded).toBeDefined();
    expect(reloaded?.bestScore).toBe(420);
    expect(reloaded?.starsFor(1)).toBe(3);
    expect(reloaded?.starsFor(2)).toBe(3);
    expect(reloaded?.completedCount).toBe(2);
  });

  it('should_save_locally_and_survive_when_remote_repository_is_offline', async () => {
    // Arrange
    const storage = new InMemoryKeyValueStorage();
    const local = new LocalProgressRepository(storage);
    const offlineRemote: IProgressRepository = {
      findByVariant: async () => {
        throw new Error('Network unavailable');
      },
      save: async () => {
        throw new Error('Network unavailable');
      },
    };
    const hybrid = new HybridProgressRepository(local, offlineRemote);

    // Act
    await hybrid.save(GameProgress.initial('lines').withHighScore(950));
    const reloaded = await hybrid.findByVariant('lines');

    // Assert
    expect(reloaded?.bestScore).toBe(950);
  });

  it('should_persist_and_hydrate_audio_locale_theme_and_home_selection_preferences', async () => {
    // Arrange
    const storage = new InMemoryKeyValueStorage();
    const audio1 = new PersistentAudioSettingsPreference(storage);
    const locale1 = new PersistentLocalePreference(storage);
    const theme1 = new PersistentThemePreference(storage);
    const home1 = new PersistentHomeSelectionPreference(storage);

    // Act
    audio1.save({ musicEnabled: false, sfxEnabled: true });
    locale1.save('en');
    theme1.save('dark');
    home1.save('fit');
    await Promise.resolve();

    // Simulate reload with fresh instances
    const audio2 = new PersistentAudioSettingsPreference(storage);
    const locale2 = new PersistentLocalePreference(storage);
    const theme2 = new PersistentThemePreference(storage);
    const home2 = new PersistentHomeSelectionPreference(storage);
    await Promise.all([
      audio2.hydrate(),
      locale2.hydrate(),
      theme2.hydrate(),
      home2.hydrate(),
    ]);

    // Assert
    expect(audio2.load()).toEqual({ musicEnabled: false, sfxEnabled: true });
    expect(locale2.load()).toBe('en');
    expect(theme2.load()).toBe('dark');
    expect(home2.load()).toBe('fit');
  });

  it('should_restore_preferences_and_progress_in_composition_root_after_restart', async () => {
    // Arrange
    const sharedStorage = new InMemoryKeyValueStorage();
    const root1 = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      keyValueStorage: sharedStorage,
      apiBaseUrl: '',
    });
    root1.settingsPreferencesController.setSfxEnabled(false);
    root1.localeController.setLocale('en');
    root1.themeController.setMode('dark');
    root1.homeSelectionPreference.save('sort');
    const localProgress = new LocalProgressRepository(sharedStorage);
    await localProgress.save(GameProgress.initial('fit').withHighScore(777).withCompletedLevel(1, 3));

    // Act: boot a brand new CompositionRoot using the same storage
    const root2 = new CompositionRoot(DEFAULT_HOME_MODE_REGISTRATIONS, undefined, undefined, {
      keyValueStorage: sharedStorage,
      apiBaseUrl: '',
    });
    await root2.restorePreferences();

    // Assert
    expect(root2.soundEffectPlayer.isSfxEnabled()).toBe(false);
    expect(root2.localeController.getLocale()).toBe('en');
    expect(root2.themeController.getMode()).toBe('dark');
    expect(root2.homeSelectionPreference.load()).toBe('sort');
    expect(root2.homeOutput.current?.selectedModeId).toBe('sort');
  });

  it('should_isolate_progress_by_session_scope_and_clear_signed_out_scope_and_legacy_keys', async () => {
    // Given (Arrange)
    const storage = new InMemoryKeyValueStorage();
    let currentScope = 'user:alice';
    const repo = new LocalProgressRepository(storage, undefined, () => currentScope);
    await storage.setItem(
      'hexablock:progress:lines',
      JSON.stringify({ bestScore: 999, starsByLevel: {} }),
    );
    await repo.save(GameProgress.initial('lines').withHighScore(1500));

    // When (Act): Switch to Bob and clear Alice + legacy keys
    currentScope = 'user:bob';
    const bobBeforeClear = await repo.findByVariant('lines');
    await repo.clearScope('user:alice', ['lines']);
    await repo.clearLegacyUnscoped(['lines']);
    await repo.save(GameProgress.initial('lines').withHighScore(250));

    // Then (Assert)
    expect(bobBeforeClear).toBeUndefined();
    expect((await repo.findByVariant('lines'))?.bestScore).toBe(250);
    expect(await storage.getItem('hexablock:progress:lines')).toBeNull();
    expect(await storage.getItem('hexablock:progress:user:alice:lines')).toBeNull();
  });

  it('should_skip_remote_sync_for_guests_and_discard_stale_remote_when_scope_changes_mid_flight', async () => {
    // Given (Arrange)
    const storage = new InMemoryKeyValueStorage();
    let currentScope = 'guest';
    let authenticated = false;
    const deferred: { resolve: () => void } = { resolve: () => undefined };
    let markRemoteStarted: () => void = () => undefined;
    const remoteStarted = new Promise<void>((resolve) => {
      markRemoteStarted = resolve;
    });
    const local = new LocalProgressRepository(storage, undefined, () => currentScope);
    const remoteFind = jest.fn(async () => {
      markRemoteStarted();
      await new Promise<void>((resolve) => {
        deferred.resolve = resolve;
      });
      return GameProgress.initial('lines').withHighScore(8888);
    });
    const remoteSave = jest.fn(async () => undefined);
    const hybrid = new HybridProgressRepository(
      local,
      { findByVariant: remoteFind, save: remoteSave },
      {
        canSyncRemote: () => authenticated,
        getScope: () => currentScope,
      },
    );

    // When (Act): Guest saves and reads without touching remote
    await hybrid.save(GameProgress.initial('lines').withHighScore(400));
    const guestLoaded = await hybrid.findByVariant('lines');

    // Then (Assert): Remote was never invoked for guest
    expect(guestLoaded?.bestScore).toBe(400);
    expect(remoteFind).not.toHaveBeenCalled();
    expect(remoteSave).not.toHaveBeenCalled();

    // When (Act): Alice starts remote read, but signs out to Bob before response arrives
    currentScope = 'user:alice';
    authenticated = true;
    const pendingAliceRead = hybrid.findByVariant('lines');
    await remoteStarted;
    currentScope = 'user:bob';
    deferred.resolve();
    const staleResult = await pendingAliceRead;

    // Then (Assert): Late remote response is discarded and never written to Bob's local storage
    expect(staleResult).toBeUndefined();
    expect(await local.findByVariant('lines')).toBeUndefined();
  });

  it('should_keep_guest_progress_ephemeral_and_persist_only_authenticated_sessions', async () => {
    // Given (Arrange)
    const persistent = new InMemoryKeyValueStorage();
    let authenticated = false;
    const storage1 = new SessionScopedKeyValueStorage(persistent, () => authenticated);

    // When (Act): Guest saves progress during session
    await storage1.setItem('hexablock:progress:guest:sort', '{"bestScore":500}');

    // Then (Assert): Available during active guest session, never written to persistent storage
    expect(await storage1.getItem('hexablock:progress:guest:sort')).toBe('{"bestScore":500}');
    expect(await persistent.getItem('hexablock:progress:guest:sort')).toBeNull();

    // When (Act): App restarts (new SessionScopedKeyValueStorage wrapping same persistent store)
    const storage2 = new SessionScopedKeyValueStorage(persistent, () => authenticated);

    // Then (Assert): Guest progress is gone after restart
    expect(await storage2.getItem('hexablock:progress:guest:sort')).toBeNull();

    // When (Act): Authenticated user saves, then signs out and removes account key
    authenticated = true;
    await storage2.setItem('hexablock:progress:user:alice:sort', '{"bestScore":900}');
    expect(await persistent.getItem('hexablock:progress:user:alice:sort')).toBe('{"bestScore":900}');

    authenticated = false;
    await storage2.removeItem('hexablock:progress:user:alice:sort');

    // Then (Assert): Account key is cleaned from persistent storage even after switching to guest
    expect(await persistent.getItem('hexablock:progress:user:alice:sort')).toBeNull();
  });

  it('should_keep_a_pending_progress_save_in_the_account_where_it_started', async () => {
    const storage = new InMemoryKeyValueStorage();
    let scope = 'user:alice';
    let release: () => void = () => undefined;
    let markStarted: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const local = new LocalProgressRepository({
      getItem: async (key) => {
        markStarted();
        await gate;
        return storage.getItem(key);
      },
      setItem: (key, value) => storage.setItem(key, value),
      removeItem: (key) => storage.removeItem(key),
    }, undefined, () => scope);
    const remoteSave = jest.fn(async () => undefined);
    const remote: IProgressRepository = {
      findByVariant: async () => undefined,
      save: remoteSave,
    };
    const repository = new HybridProgressRepository(local, remote, {
      canSyncRemote: () => true,
      getScope: () => scope,
    });

    const pendingSave = repository.save(GameProgress.initial('lines').withHighScore(123));
    await started;
    scope = 'user:bob';
    release();
    await pendingSave;

    expect(await storage.getItem('hexablock:progress:user:alice:lines')).toContain('123');
    expect(await storage.getItem('hexablock:progress:user:bob:lines')).toBeNull();
    expect(remoteSave).not.toHaveBeenCalled();
  });
});

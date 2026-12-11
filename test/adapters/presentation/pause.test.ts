import { PauseModeMother, PauseTestAPI } from '../../_support/pause/pause-test-api';

describe('Pause presentation (Screen 08 · Pausa / SUI-09, SUI-10, SUI-08)', () => {
  it('should_present_pause_title_mode_name_and_level_label_when_opened_for_level_match', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build();

    // When (Act)
    api.whenPauseIsOpened('fit', 4);

    // Then (Assert)
    const view = api.currentView();
    expect(view).toBeDefined();
    expect(view?.isOpen).toBe(true);
    expect(view?.gameId).toBe('fit');
    expect(view?.title).toEqual({ key: 'pause.title' });
    expect(view?.modeName).toEqual({ key: 'game.fit.name' });
    expect(view?.levelLabel).toEqual({ key: 'common.level_n', parameters: { n: 4 } });
    expect(view?.accentColor).toBe('#D97706');
    expect(view?.canOpenSettings).toBe(true);
    expect(view?.confirmation).toBeNull();
  });

  it('should_omit_level_label_when_opened_for_direct_match', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build();

    // When (Act)
    api.whenPauseIsOpened('lines', null);

    // Then (Assert)
    const view = api.currentView();
    expect(view?.isOpen).toBe(true);
    expect(view?.modeName).toEqual({ key: 'game.lines.name' });
    expect(view?.levelLabel).toBeNull();
  });

  it('should_close_overlay_and_notify_navigation_when_resuming_match', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build().whenPauseIsOpened('merge');

    // When (Act)
    api.whenResumeIsPressed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([{ kind: 'RESUME' }]);
  });

  it('should_require_confirmation_before_restarting_and_restart_only_on_confirm', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build().whenPauseIsOpened('fit', 4);

    // When (Act)
    api.whenRestartIsRequested();

    // Then (Assert)
    expect(api.navigationEvents()).toEqual([]);
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toEqual({
      kind: 'RESTART',
      title: { key: 'pause.restart' },
      message: { key: 'pause.restart_confirm' },
      cancelLabel: { key: 'pause.keep_playing' },
      confirmLabel: { key: 'pause.restart' },
    });

    // When (Act)
    api.whenPendingActionIsConfirmed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([
      { kind: 'RESTART', gameId: 'fit', levelNumber: 4 },
    ]);
  });

  it('should_require_confirmation_before_exiting_to_home_from_pause_menu', () => {
    // Given (Arrange) — even inside a level-based game, Pause → Exit goes to Home and warns progress loss
    const api = new PauseTestAPI().build().whenPauseIsOpened('sort', 2);

    // When (Act)
    api.whenExitIsRequested();

    // Then (Assert)
    expect(api.navigationEvents()).toEqual([]);
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toEqual({
      kind: 'EXIT',
      title: { key: 'pause.exit' },
      message: { key: 'pause.exit_confirm' },
      cancelLabel: { key: 'pause.keep_playing' },
      confirmLabel: { key: 'pause.exit_action' },
    });

    // When (Act)
    api.whenPendingActionIsConfirmed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([{ kind: 'EXIT_TO_HOME', gameId: 'sort' }]);
  });

  it('should_inform_score_will_be_saved_when_exiting_endless_mode', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build().whenExitConfirmationIsOpened('lines', null, 'EXIT');

    // Then (Assert)
    expect(api.currentView()?.confirmation).toEqual({
      kind: 'EXIT',
      title: { key: 'pause.exit' },
      message: { key: 'pause.exit_save_confirm' },
      cancelLabel: { key: 'pause.keep_playing' },
      confirmLabel: { key: 'pause.exit_action' },
    });

    // When (Act)
    api.whenPendingActionIsConfirmed();

    // Then (Assert)
    expect(api.navigationEvents()).toEqual([{ kind: 'EXIT_TO_HOME', gameId: 'lines' }]);
  });

  it('should_navigate_to_levels_when_back_exit_to_levels_is_confirmed', () => {
    // Given (Arrange) — in-game Back on a level-based game opens EXIT_TO_LEVELS
    const api = new PauseTestAPI()
      .build()
      .whenExitConfirmationIsOpened('fit', 4, 'EXIT_TO_LEVELS');

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toEqual({
      kind: 'EXIT_TO_LEVELS',
      title: { key: 'pause.exit_levels' },
      message: { key: 'pause.exit_levels_confirm' },
      cancelLabel: { key: 'pause.keep_playing' },
      confirmLabel: { key: 'pause.exit_levels_action' },
    });

    // When (Act)
    api.whenPendingActionIsConfirmed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([{ kind: 'EXIT_TO_LEVELS', gameId: 'fit' }]);
  });

  it('should_return_to_pause_menu_without_navigating_when_canceling_confirmation', () => {
    // Given (Arrange)
    const api = new PauseTestAPI()
      .build()
      .whenPauseIsOpened('lines')
      .whenExitIsRequested();

    // When (Act)
    api.whenPendingActionIsCanceled();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([]);
  });

  it('should_keep_pause_open_and_open_settings_when_settings_enabled', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build().whenPauseIsOpened('fit', 3);

    // When (Act)
    api.whenSettingsIsPressed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([{ kind: 'OPEN_SETTINGS' }]);
  });

  it('should_ignore_open_settings_when_settings_access_is_disabled', () => {
    // Given (Arrange)
    const api = new PauseTestAPI()
      .givenSettingsAccessDisabled()
      .build()
      .whenPauseIsOpened('fit', 3);

    // When (Act)
    api.whenSettingsIsPressed();

    // Then (Assert)
    expect(api.currentView()?.canOpenSettings).toBe(false);
    expect(api.navigationEvents()).toEqual([]);
  });

  it('should_cancel_confirmation_first_or_resume_when_handling_back', () => {
    // Given (Arrange)
    const api = new PauseTestAPI()
      .build()
      .whenPauseIsOpened('merge')
      .whenRestartIsRequested();

    // When (Act) — first back cancels confirmation
    api.whenHardwareBackIsPressed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([]);

    // When (Act) — second back resumes match
    api.whenHardwareBackIsPressed();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.navigationEvents()).toEqual([{ kind: 'RESUME' }]);
  });

  it('should_present_custom_fifth_variant_metadata_without_mode_conditionals', () => {
    // Given (Arrange)
    const fifthVariant = PauseModeMother.fifthVariant();
    const api = new PauseTestAPI().givenCustomMode(fifthVariant).build();

    // When (Act)
    api.whenPauseIsOpened(fifthVariant.id, 7);

    // Then (Assert)
    const view = api.currentView();
    expect(view?.modeName).toEqual({ key: fifthVariant.nameKey });
    expect(view?.accentColor).toBe(fifthVariant.accentColor);
    expect(view?.levelLabel).toEqual({ key: 'common.level_n', parameters: { n: 7 } });
  });

  it('should_open_directly_into_exit_confirmation_and_resume_when_cancelled', () => {
    // Given (Arrange)
    const api = new PauseTestAPI().build();

    // When (Act) — opened directly via in-game back button
    api.whenExitConfirmationIsOpened('lines');

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(true);
    expect(api.currentView()?.confirmation?.kind).toBe('EXIT');

    // When (Act) — cancelling closes the overlay and resumes directly
    api.whenPendingActionIsCanceled();

    // Then (Assert)
    expect(api.currentView()?.isOpen).toBe(false);
    expect(api.currentView()?.confirmation).toBeNull();
    expect(api.navigationEvents()).toEqual([{ kind: 'RESUME' }]);
  });
});

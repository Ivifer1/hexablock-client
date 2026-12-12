export type { IAssetResolver } from './IAssetResolver';
export type { IAuthActionController } from './IAuthActionController';
export type { IAuthFormController } from './IAuthFormController';
export type {
  AuthCredentials,
  AuthGatewayErrorCode,
  AuthGatewayResult,
  IAuthGatewayPort,
  UsernameAvailabilityResult,
} from './IAuthGatewayPort';
export type { IAuthMockModeController } from './IAuthMockModeController';
export type { IAuthNavigationPort } from './IAuthNavigationPort';
export type {
  AuthFieldValidationErrors,
  AuthFormFields,
  IAuthValidationPolicy,
} from './IAuthValidationPolicy';
export {
  STANDARD_MUSIC_TRACKS,
  STANDARD_SOUND_EFFECTS,
} from './audio-types';
export type {
  AudioResourceSource,
  MusicTrackId,
  SoundEffectId,
} from './audio-types';
export type { IAudioAssetCatalog } from './IAudioAssetCatalog';
export type { IAudioEnginePort } from './IAudioEnginePort';
export type { IAudioOutputDriver } from './IAudioOutputDriver';
export type {
  AudioSettingsSnapshot,
  IAudioSettingsPreference,
} from './IAudioSettingsPreference';
export type { IGameAudioEventListener } from './IGameAudioEventListener';
export type { IGameEventSoundPolicy } from './IGameEventSoundPolicy';
export type { IMusicPlayer } from './IMusicPlayer';
export type { ISoundEffectPlayer } from './ISoundEffectPlayer';
export type {
  IBackendHealthChecker,
  IBackendStatusPort,
  IBackendStatusReader,
} from './IBackendStatusPort';
export type { IClockPort } from './IClockPort';
export type { IDefeatController } from './IDefeatController';
export type { IDefeatNavigationPort } from './IDefeatNavigationPort';
export type { IErrorReporterPort } from './IErrorReporterPort';
export type { IGameModeCatalog, IGameModeRegistry } from './IGameModeRegistry';
export type { IGamePieceActionsController } from './IGamePieceActionsController';
export type { IGamePlayController } from './IGamePlayController';
export type { IMergeGamePlayController } from './IMergeGamePlayController';
export type { IGameSessionStore } from './IGameSessionStore';
export type { IHomeController } from './IHomeController';
export type { HomeDestination, IHomeNavigationPort } from './IHomeNavigationPort';
export type { IHomeProgressProvider } from './IHomeProgressProvider';
export type { IHomeSelectionPreference } from './IHomeSelectionPreference';
export type { HomeSessionSnapshot, IHomeSessionReader } from './IHomeSessionReader';
export type { IKeyValueStoragePort } from './IKeyValueStoragePort';
export type { ILevelCatalogProvider, LevelCatalogResult } from './ILevelCatalogProvider';
export type { ILevelSelectionController } from './ILevelSelectionController';
export type { ILevelSelectionNavigationPort } from './ILevelSelectionNavigationPort';
export type { ILevelSource } from './ILevelSource';
export type { ILocaleCatalog, LocaleDescriptor } from './ILocaleCatalog';
export type { ILocaleController } from './ILocaleController';
export type { ILocalePreference } from './ILocalePreference';
export type { ILoggerPort } from './ILoggerPort';
export type { IOutcomeFixtureProvider } from './IOutcomeFixtureProvider';
export type {
  DefeatMetricsEvaluation,
  IOutcomeMetricsPolicy,
  IOutcomeMetricsPolicyRegistry,
  VictoryMetricsEvaluation,
} from './IOutcomeMetricsPolicy';
export type { IPauseController } from './IPauseController';
export type { IPauseNavigationPort } from './IPauseNavigationPort';
export type { IFriendsGateway } from './IFriendsGateway';
export type {
  ILeaderboardGateway,
  RemoteLeaderboardQuery,
  RemoteScoreSubmission,
} from './ILeaderboardGateway';
export type { IProgressRepository } from './IProgressRepository';
export type { IRoguelikeActionsController } from './IRoguelikeActionsController';
export type { IRoguelikeController } from './IRoguelikeController';
export type { IRoguelikePackController } from './IRoguelikePackController';
export type { IRoguelikeShopController } from './IRoguelikeShopController';
export type { ISessionActionsPort } from './ISessionActionsPort';
export type { ISessionResettable } from './ISessionResettable';
export type { ISettingsAccountController } from './ISettingsAccountController';
export type { ISettingsNavigationPort } from './ISettingsNavigationPort';
export type { ISettingsPreferencesController } from './ISettingsPreferencesController';
export type { IFitHistoryController } from './IFitHistoryController';
export type { IFitSessionController } from './IFitSessionController';
export type { IFitMoveActionsController } from './IFitMoveActionsController';
export type { IFitGamePlayOutputPort } from './output/IFitGamePlayOutputPort';
export type { ISortSessionController } from './ISortGamePlayController';
export type { ISortMoveActionsController } from './ISortMoveActionsController';
export type { ISortGamePlayOutputPort } from './output/ISortGamePlayOutputPort';
export type { ITextCatalog, LocaleCode, SupportedLocale } from './ITextCatalog';
export type { IThemeController } from './IThemeController';
export type { IThemePreference, ThemeMode } from './IThemePreference';
export type { ITokenStoragePort } from './ITokenStoragePort';
export type { IUseCase } from './IUseCase';
export type { IVariantLevelSource } from './IVariantLevelSource';
export type { IVictoryController } from './IVictoryController';
export type { IVictoryNavigationPort } from './IVictoryNavigationPort';
export type { PreferenceSaveResult } from './PreferenceSaveResult';

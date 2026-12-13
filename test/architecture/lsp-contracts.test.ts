/**
 * @jest-environment node
 */
import { StaticAssetResolver } from '../../src/adapters/assets';
import { BoardBuilder } from '../../src/domain/board/board-builder';
import { SeededRandom } from '../../src/domain/random/seeded-random';
import { GameStatus } from '../../src/domain/rules/game-status';
import type { BaseGameState } from '../../src/domain/rules/game-state';
import type { IGameRules } from '../../src/domain/rules/igame-rules';
import type { IGameVariantFactory } from '../../src/domain/rules/igame-variant-factory';
import { HexCoord } from '../../src/domain/topology/hex-coord';
import { HexDirection } from '../../src/domain/topology/hex-direction';
import { HexGeometryFactory } from '../../src/domain/topology/hex-geometry-factory';
import type { ICoord } from '../../src/domain/topology/icoord';
import { HexaFitVariantFactory } from '../../src/domain/variants/hexa-fit';
import { HexaLinesVariantFactory } from '../../src/domain/variants/hexa-lines';
import { HexaMergeVariantFactory, MergeTile } from '../../src/domain/variants/hexa-merge';
import { HexaRelicVariantFactory } from '../../src/domain/variants/hexa-relic';
import { HexaSortVariantFactory } from '../../src/domain/variants/hexa-sort';
import { GameModeRegistry } from '../../src/adapters/GameModeRegistry';
import { StaticTextCatalog } from '../../src/adapters/i18n';
import {
  AuthMockModeController,
  DefaultAuthValidationPolicy,
  DefaultHomeProgressProvider,
  DefaultLevelCatalogProvider,
  HomeSelectionPreference,
  InMemoryHomeSessionReader,
  InMemoryThemePreference,
  MockAuthGateway,
  NoopAuthGateway,
  ThemeController,
  ToggleableAuthGateway,
} from '../../src/adapters/presentation';
import {
  AuthOutputStore,
  DefeatOutputStore,
  GameControlsOutputStore,
  GameHudOutputStore,
  HomeOutputStore,
  LevelSelectionOutputStore,
  VictoryOutputStore,
} from '../../src/adapters/state';
import type { GameModeDescriptor } from '../../src/application/modes';
import type {
  IAssetResolver,
  IAuthGatewayPort,
  IAuthValidationPolicy,
  IGameModeRegistry,
  IHomeProgressProvider,
  IHomeSelectionPreference,
  IHomeSessionReader,
  ILevelCatalogProvider,
  ITextCatalog,
  IThemeController,
  IThemePreference,
  ThemeMode,
} from '../../src/application/ports';
import type {
  AuthViewDTO,
  DefeatViewDTO,
  GameControlsDTO,
  GameHudDTO,
  HomeViewDTO,
  LevelSelectionViewDTO,
  VictoryViewDTO,
} from '../../src/application/dtos';

const sampleDescriptor: GameModeDescriptor = {
  id: 'mode-a',
  nameKey: 'game.a.name',
  descriptionKey: 'game.a.desc',
  entryKind: 'DIRECT',
  progressDescriptor: 'best',
  previewKey: 'mode-a',
  iconKey: 'mode-a',
  accentColor: '#0891B2',
  hudComponents: ['score'],
  controls: ['pause'],
};

describe('LSP contract suites', () => {
  describe.each<{ name: string; create: () => IGameModeRegistry }>([
    { name: 'GameModeRegistry', create: () => new GameModeRegistry() },
  ])('IGameModeRegistry contract: $name', ({ create }) => {
    it('should_preserve_order_lookup_and_reject_duplicates_when_managing_modes', () => {
      // Arrange
      const registry = create();
      const secondDescriptor: GameModeDescriptor = {
        ...sampleDescriptor,
        id: 'mode-b',
        entryKind: 'LEVELS',
      };

      // Act
      registry.register(sampleDescriptor);
      registry.register(secondDescriptor);

      // Assert
      expect(registry.findById('mode-a')).toBe(sampleDescriptor);
      expect(registry.findById('unknown')).toBeUndefined();
      expect(registry.findAll()).toEqual([sampleDescriptor, secondDescriptor]);
      expect(() => registry.register(sampleDescriptor)).toThrow();
    });
  });

  describe.each<{ name: string; create: () => IHomeSelectionPreference }>([
    { name: 'HomeSelectionPreference', create: () => new HomeSelectionPreference() },
  ])('IHomeSelectionPreference contract: $name', ({ create }) => {
    it('should_persist_and_overwrite_selected_mode_when_saved', () => {
      // Arrange
      const preference = create();

      // Act & Assert
      expect(preference.load()).toBeNull();
      preference.save('mode-a');
      expect(preference.load()).toBe('mode-a');
      preference.save('mode-b');
      expect(preference.load()).toBe('mode-b');
    });
  });

  describe.each<{ name: string; create: () => ITextCatalog }>([
    {
      name: 'StaticTextCatalog',
      create: () =>
        new StaticTextCatalog(
          {
            'greeting.user': { es: 'Hola {user}', en: 'Hello {user}' },
          },
          'es',
        ),
    },
  ])('ITextCatalog contract: $name', ({ create }) => {
    it('should_resolve_locales_interpolate_parameters_and_fallback_to_key', () => {
      // Arrange
      const catalog = create();

      // Act & Assert
      expect(catalog.resolve({ key: 'greeting.user', parameters: { user: 'Ana' } })).toBe('Hola Ana');
      expect(catalog.resolve({ key: 'greeting.user', parameters: { user: 'Ana' } }, 'en')).toBe(
        'Hello Ana',
      );
      expect(catalog.resolve('missing.key')).toBe('missing.key');
    });
  });

  interface OutputStoreHarness<TView> {
    readonly name: string;
    create(): {
      readonly current: TView | undefined;
      present(view: TView): void;
      subscribe(listener: (view: TView) => void): () => void;
    };
    sampleView: TView;
  }

  const outputStoreHarnesses: readonly OutputStoreHarness<unknown>[] = [
    {
      name: 'AuthOutputStore',
      create: () => {
        const store = new AuthOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentAuth(view as AuthViewDTO),
          subscribe: (listener) => store.subscribe(listener as (view: AuthViewDTO) => void),
        };
      },
      sampleView: {
        mode: 'LOGIN',
        origin: 'HOME',
        title: { key: 'login.title' },
        subtitle: { key: 'login.subtitle' },
        backLabel: { key: 'common.back' },
        identifier: '',
        password: '',
        confirmPassword: '',
        isPasswordVisible: false,
        isConfirmPasswordVisible: false,
        status: 'IDLE',
        canSubmit: false,
        submitLabel: { key: 'login.submit' },
        switchModeLabel: { key: 'login.register_link' },
        guestLabel: { key: 'login.guest' },
        showGuestAction: true,
        identifierHint: null,
        passwordHint: null,
        usernameAvailability: 'IDLE',
        fieldErrors: { identifier: null, password: null, confirmPassword: null },
        fieldSuccess: { identifier: null, password: null, confirmPassword: null },
        formError: null,
      } satisfies AuthViewDTO,
    },
    {
      name: 'HomeOutputStore',
      create: () => {
        const store = new HomeOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentHome(view as HomeViewDTO),
          subscribe: (listener) => store.subscribe(listener as (view: HomeViewDTO) => void),
        };
      },
      sampleView: {
        state: 'EMPTY',
        title: { key: 'app.title' },
        settingsLabel: { key: 'home.settings' },
        heroTitle: { key: 'home.hero_title' },
        heroSubtitle: { key: 'home.hero_subtitle' },
        modes: [],
        selectedModeId: null,
        errorMessage: null,
        sessionLabel: { key: 'common.sign_in' },
        hasSession: false,
        isPointsAvailable: true,
        backendStatus: 'OFFLINE',
      } satisfies HomeViewDTO,
    },
    {
      name: 'GameHudOutputStore',
      create: () => {
        const store = new GameHudOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentHud(view as GameHudDTO),
          subscribe: (listener) => store.subscribe(listener as (view: GameHudDTO) => void),
        };
      },
      sampleView: {
        gameId: 'mode-a',
        title: { key: 'game.a.name' },
        levelNumber: null,
        score: 100,
        bestScore: 200,
        moves: 5,
        elapsedSeconds: 30,
        goalsCompleted: null,
        goalsTotal: null,
        trayLabel: null,
      } satisfies GameHudDTO,
    },
    {
      name: 'GameControlsOutputStore',
      create: () => {
        const store = new GameControlsOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentControls(view as GameControlsDTO),
          subscribe: (listener) => store.subscribe(listener as (view: GameControlsDTO) => void),
        };
      },
      sampleView: {
        controls: [{ action: 'PAUSE', enabled: true, directionIndex: null, label: { key: 'pause' } }],
      } satisfies GameControlsDTO,
    },
    {
      name: 'LevelSelectionOutputStore',
      create: () => {
        const store = new LevelSelectionOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentLevelSelection(view as LevelSelectionViewDTO),
          subscribe: (listener) => store.subscribe(listener as (view: LevelSelectionViewDTO) => void),
        };
      },
      sampleView: {
        state: 'NORMAL',
        gameId: 'mode-a',
        title: { key: 'levels.title' },
        showsStars: true,
        completedCount: 1,
        totalCount: 15,
        levels: [],
        isOffline: false,
        availableActions: ['RETRY'],
      } satisfies LevelSelectionViewDTO,
    },
    {
      name: 'VictoryOutputStore',
      create: () => {
        const store = new VictoryOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentVictory(view as VictoryViewDTO),
          subscribe: (listener) => store.subscribe(listener as (view: VictoryViewDTO) => void),
        };
      },
      sampleView: {
        gameId: 'mode-a',
        title: { key: 'victory.title' },
        score: 300,
        result: { kind: 'SCORE_ONLY', score: 300 },
        isNewBest: true,
        hasNextLevel: false,
        canKeepPlaying: false,
        availableActions: ['NEW_GAME', 'GO_HOME'],
      } satisfies VictoryViewDTO,
    },
    {
      name: 'DefeatOutputStore',
      create: () => {
        const store = new DefeatOutputStore();
        return {
          get current() {
            return store.current;
          },
          present: (view) => store.presentDefeat(view as DefeatViewDTO),
          subscribe: (listener) => store.subscribe(listener as (view: DefeatViewDTO) => void),
        };
      },
      sampleView: {
        gameId: 'mode-a',
        title: { key: 'defeat.title' },
        reasonLabel: { key: 'defeat.no_moves' },
        score: 50,
        reason: 'NO_VALID_MOVES',
        completedGoals: null,
        totalGoals: null,
        bestScore: 200,
        isNewBest: false,
        availableActions: ['RETRY', 'GO_HOME'],
      } satisfies DefeatViewDTO,
    },
  ];

  describe.each(outputStoreHarnesses)('Output store contract: $name', ({ create, sampleView }) => {
    it('should_store_latest_view_and_notify_only_active_subscribers_when_presented', () => {
      // Arrange
      const store = create();
      const received: unknown[] = [];
      const unsubscribe = store.subscribe((view) => received.push(view));

      // Act
      expect(store.current).toBeUndefined();
      store.present(sampleView);
      unsubscribe();
      store.present(sampleView);

      // Assert
      expect(store.current).toBe(sampleView);
      expect(received).toEqual([sampleView]);
    });
  });

  describe.each<{ name: string; create: () => IAssetResolver<string> }>([
    {
      name: 'StaticAssetResolver',
      create: () => new StaticAssetResolver({ 'mode-a': 'asset-a' }),
    },
  ])('IAssetResolver contract: $name', ({ create }) => {
    it('should_resolve_known_key_and_return_null_for_missing_or_prototype_keys', () => {
      // Arrange
      const resolver = create();

      // Act & Assert
      expect(resolver.resolve('mode-a')).toBe('asset-a');
      expect(resolver.resolve('missing')).toBeNull();
      expect(resolver.resolve('constructor')).toBeNull();
    });
  });

  describe.each<{ name: string; create: () => IHomeProgressProvider }>([
    {
      name: 'DefaultHomeProgressProvider',
      create: () => new DefaultHomeProgressProvider(),
    },
  ])('IHomeProgressProvider contract: $name', ({ create }) => {
    it('should_return_valid_progress_dto_for_known_and_unknown_descriptors', () => {
      // Arrange
      const provider = create();

      // Act
      const best = provider.getProgress(sampleDescriptor);
      const levels = provider.getProgress({
        ...sampleDescriptor,
        progressDescriptor: 'levels',
        totalLevels: 12,
      });
      const fallback = provider.getProgress({
        ...sampleDescriptor,
        progressDescriptor: 'custom-unknown',
      });

      // Assert
      expect(best).toEqual({ kind: 'NONE' });
      expect(levels).toEqual({ kind: 'LEVELS', completed: 0, total: 12 });
      expect(fallback).toEqual({ kind: 'NONE' });
    });
  });

  describe.each<{ name: string; create: () => IHomeSessionReader }>([
    {
      name: 'InMemoryHomeSessionReader',
      create: () => new InMemoryHomeSessionReader(),
    },
  ])('IHomeSessionReader contract: $name', ({ create }) => {
    it('should_return_consistent_session_snapshot_when_queried', () => {
      // Arrange
      const reader = create();

      // Act
      const snapshot = reader.getSnapshot();

      // Assert
      expect(typeof snapshot.isAuthenticated).toBe('boolean');
      expect(snapshot.displayName === null || typeof snapshot.displayName === 'string').toBe(true);
    });
  });

  describe.each<{ name: string; create: () => IThemePreference }>([
    {
      name: 'InMemoryThemePreference',
      create: () => new InMemoryThemePreference(),
    },
  ])('IThemePreference contract: $name', ({ create }) => {
    it('should_persist_and_overwrite_theme_mode_when_saved', () => {
      // Arrange
      const preference = create();

      // Act & Assert
      expect(preference.load()).toBeNull();
      preference.save('dark');
      expect(preference.load()).toBe('dark');
      preference.save('light');
      expect(preference.load()).toBe('light');
    });
  });

  describe.each<{ name: string; create: () => IThemeController }>([
    {
      name: 'ThemeController',
      create: () => new ThemeController(new InMemoryThemePreference(), 'light'),
    },
  ])('IThemeController contract: $name', ({ create }) => {
    it('should_toggle_set_and_notify_only_active_subscribers_when_mode_changes', () => {
      // Arrange
      const controller = create();
      const observed: ThemeMode[] = [];
      const unsubscribe = controller.subscribe((mode) => observed.push(mode));

      // Act
      expect(controller.getMode()).toBe('light');
      const toggled = controller.toggleTheme();
      controller.setMode('dark');
      controller.setMode('light');
      unsubscribe();
      controller.toggleTheme();

      // Assert
      expect(toggled).toBe('dark');
      expect(controller.getMode()).toBe('dark');
      expect(observed).toEqual(['dark', 'light']);
    });
  });

  describe.each<{ name: string; create: () => IAuthValidationPolicy }>([
    { name: 'DefaultAuthValidationPolicy', create: () => new DefaultAuthValidationPolicy() },
  ])('IAuthValidationPolicy contract: $name', ({ create }) => {
    it('should_validate_login_and_register_fields_without_throwing', () => {
      // Arrange
      const policy = create();

      // Act
      const emptyLogin = policy.validateForm('LOGIN', {
        identifier: '',
        password: '',
        confirmPassword: '',
      });
      const validRegister = policy.validateForm('REGISTER', {
        identifier: 'player',
        password: 'password123',
        confirmPassword: 'password123',
      });

      // Assert
      expect(emptyLogin.identifier).toBeTruthy();
      expect(emptyLogin.password).toBeTruthy();
      expect(emptyLogin.confirmPassword).toBeNull();
      expect(validRegister).toEqual({
        identifier: null,
        password: null,
        confirmPassword: null,
      });
    });
  });

  describe.each<{ name: string; create: () => IAuthGatewayPort }>([
    { name: 'NoopAuthGateway', create: () => new NoopAuthGateway() },
    { name: 'MockAuthGateway', create: () => new MockAuthGateway() },
    {
      name: 'ToggleableAuthGateway',
      create: () =>
        new ToggleableAuthGateway(
          new AuthMockModeController(false),
          new MockAuthGateway(),
          new NoopAuthGateway(),
        ),
    },
  ])('IAuthGatewayPort contract: $name', ({ create }) => {
    it('should_resolve_typed_results_for_login_and_register_without_throwing', async () => {
      // Arrange
      const gateway = create();

      // Act
      const loginRes = await gateway.login({ identifier: 'a', password: 'password123' });
      const registerRes = await gateway.register({ identifier: 'a', password: 'password123' });

      // Assert
      expect(typeof loginRes.ok).toBe('boolean');
      expect(typeof registerRes.ok).toBe('boolean');
    });
  });

  describe.each<{ name: string; create: () => ILevelCatalogProvider }>([
    { name: 'DefaultLevelCatalogProvider', create: () => new DefaultLevelCatalogProvider() },
  ])('ILevelCatalogProvider contract: $name', ({ create }) => {
    it('should_return_typed_level_catalog_result_for_any_mode_descriptor', async () => {
      // Arrange
      const provider = create();
      const levelMode: GameModeDescriptor = {
        ...sampleDescriptor,
        entryKind: 'LEVELS',
        progressDescriptor: 'levels',
        totalLevels: 5,
      };

      // Act
      const result = await provider.loadLevels(levelMode);

      // Assert
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.levels).toHaveLength(5);
        expect(result.levels[0].status).toBe('AVAILABLE');
      }
    });
  });

  type AnyVariantFactory = IGameVariantFactory<
    unknown,
    unknown,
    BaseGameState<unknown>,
    unknown,
    ICoord,
    unknown
  >;

  const variantFactories: readonly { readonly name: string; create: () => AnyVariantFactory }[] = [
    {
      name: 'HexaLinesVariantFactory',
      create: () => new HexaLinesVariantFactory() as unknown as AnyVariantFactory,
    },
    {
      name: 'HexaMergeVariantFactory',
      create: () => new HexaMergeVariantFactory() as unknown as AnyVariantFactory,
    },
    {
      name: 'HexaSortVariantFactory',
      create: () => new HexaSortVariantFactory() as unknown as AnyVariantFactory,
    },
    {
      name: 'HexaFitVariantFactory',
      create: () => new HexaFitVariantFactory() as unknown as AnyVariantFactory,
    },
    {
      name: 'HexaRelicVariantFactory',
      create: () => new HexaRelicVariantFactory() as unknown as AnyVariantFactory,
    },
  ];

  describe.each(variantFactories)('IGameVariantFactory contract: $name', ({ create }) => {
    it('should_assemble_coherent_domain_family_when_substituted_interchangeably', () => {
      // Arrange
      const factory = create();
      const random = new SeededRandom(42);

      // Act
      const shape = factory.createBoardShape();
      const topology = factory.createTopology();
      const pieceSource = factory.createPieceSource(random);
      const rules = factory.createRules(random);
      const scoring = factory.createScoringPolicy();
      const undoLimit = factory.createUndoLimit();
      const progressModel = factory.createProgressModel();
      const coords = shape.allCoords();

      // Assert
      expect(shape.cellCount).toBeGreaterThan(0);
      expect(coords).toHaveLength(shape.cellCount);
      expect(shape.contains(coords[0])).toBe(true);
      expect(topology.getNeighbors(coords[0]).length).toBeGreaterThan(0);
      expect(pieceSource.hasNext()).toBe(true);
      expect(pieceSource.next()).toBeDefined();
      expect(typeof rules.isValidMove).toBe('function');
      expect(typeof rules.applyMove).toBe('function');
      expect(typeof rules.resolve).toBe('function');
      expect(typeof rules.evaluateStatus).toBe('function');
      expect(typeof rules.hasValidMoves).toBe('function');
      expect(typeof scoring.calculateTurnScore).toBe('function');
      expect(typeof undoLimit.isDisabled()).toBe('boolean');
      expect(typeof undoLimit.isUnlimited()).toBe('boolean');
      expect(typeof progressModel.extractScore).toBe('function');
      expect(typeof progressModel.isGoalCompleted).toBe('function');
      expect(typeof progressModel.calculateStars).toBe('function');
    });
  });

  interface RulesLspScenario {
    readonly name: string;
    createScenario(): {
      readonly rules: IGameRules<unknown, unknown, BaseGameState<unknown>>;
      readonly initialState: BaseGameState<unknown>;
      readonly validMove: unknown;
      readonly invalidMove: unknown;
      readonly extractScore: (state: BaseGameState<unknown>) => number;
      readonly calculateStars: (state: BaseGameState<unknown>) => number | undefined;
    };
  }

  const rulesScenarios: readonly RulesLspScenario[] = [
    {
      name: 'LinesRules',
      createScenario: () => {
        const factory = new HexaLinesVariantFactory();
        const random = new SeededRandom(42);
        const pieceSource = factory.createPieceSource(random);
        const initialState = factory.createInitialState(pieceSource);
        const rules = factory.createRules(random, pieceSource);
        const progressModel = factory.createProgressModel();
        return {
          rules: rules as unknown as IGameRules<unknown, unknown, BaseGameState<unknown>>,
          initialState,
          validMove: { trayIndex: 0, anchor: new HexCoord(0, 0) },
          invalidMove: { trayIndex: 99, anchor: new HexCoord(0, 0) },
          extractScore: (state) => progressModel.extractScore(state as typeof initialState),
          calculateStars: (state) => progressModel.calculateStars(state as typeof initialState),
        };
      },
    },
    {
      name: 'HexaMergeRules',
      createScenario: () => {
        const factory = new HexaMergeVariantFactory();
        const random = new SeededRandom(42);
        const pieceSource = factory.createPieceSource(random);
        const baseState = factory.createInitialState(random, pieceSource);
        const pinnedBoard = BoardBuilder.fromFactory<MergeTile, HexCoord, HexDirection>(
          new HexGeometryFactory(),
        )
          .withRegularShape(2)
          .build()
          .setCell(new HexCoord(2, 0), new MergeTile(2));
        const initialState = Object.freeze({ ...baseState, board: pinnedBoard, highestTile: 2 });
        const rules = factory.createRules(random, pieceSource);
        const progressModel = factory.createProgressModel();
        return {
          rules: rules as unknown as IGameRules<unknown, unknown, BaseGameState<unknown>>,
          initialState,
          validMove: { direction: HexDirection.WEST },
          invalidMove: { direction: HexDirection.EAST },
          extractScore: (state) => progressModel.extractScore(state as typeof initialState),
          calculateStars: (state) => progressModel.calculateStars(state as typeof initialState),
        };
      },
    },
    {
      name: 'HexaSortRules',
      createScenario: () => {
        const factory = new HexaSortVariantFactory();
        const random = new SeededRandom(42);
        const pieceSource = factory.createPieceSource(random);
        const initialState = factory.createInitialState(pieceSource);
        const rules = factory.createRules(random, pieceSource);
        const progressModel = factory.createProgressModel();
        return {
          rules: rules as unknown as IGameRules<unknown, unknown, BaseGameState<unknown>>,
          initialState,
          validMove: { target: initialState.board.getEmptyCoords()[0] },
          invalidMove: { target: new HexCoord(99, 99) },
          extractScore: (state) => progressModel.extractScore(state as typeof initialState),
          calculateStars: (state) => progressModel.calculateStars(state as typeof initialState),
        };
      },
    },
    {
      name: 'HexaFitRules',
      createScenario: () => {
        const factory = new HexaFitVariantFactory();
        const initialState = factory.createInitialState();
        const rules = factory.createRules();
        const progressModel = factory.createProgressModel();
        return {
          rules: rules as unknown as IGameRules<unknown, unknown, BaseGameState<unknown>>,
          initialState,
          validMove: { kind: 'rotate', pieceId: initialState.trayPieces[0].id, steps: 1 },
          invalidMove: { kind: 'place', pieceId: 'non-existent', anchor: new HexCoord(0, 0) },
          extractScore: (state) => progressModel.extractScore(state as typeof initialState),
          calculateStars: (state) => progressModel.calculateStars(state as typeof initialState),
        };
      },
    },
    {
      name: 'HexaRelicRules',
      createScenario: () => {
        const factory = new HexaRelicVariantFactory();
        const random = new SeededRandom(42);
        const initialState = factory.createInitialState(random);
        const rules = factory.createRules(random);
        const progressModel = factory.createProgressModel();
        return {
          rules: rules as unknown as IGameRules<unknown, unknown, BaseGameState<unknown>>,
          initialState,
          validMove: {
            type: 'PLACE_TILE',
            handIndex: 0,
            coord: initialState.board.getEmptyCoords()[0],
          },
          invalidMove: { type: 'PLACE_TILE', handIndex: 99, coord: new HexCoord(0, 0) },
          extractScore: (state) => progressModel.extractScore(state as typeof initialState),
          calculateStars: (state) => progressModel.calculateStars(state as typeof initialState),
        };
      },
    },
  ];

  describe.each(rulesScenarios)('IGameRules contract: $name', ({ createScenario }) => {
    it('should_validate_apply_immutably_and_resolve_when_substituting_variant_rules', () => {
      // Arrange
      const { rules, initialState, validMove, invalidMove, extractScore, calculateStars } =
        createScenario();

      // Act
      const initialStatus = rules.evaluateStatus(initialState);
      const hasMoves = rules.hasValidMoves(initialState);
      const invalidAllowed = rules.isValidMove(initialState, invalidMove);
      const validAllowed = rules.isValidMove(initialState, validMove);
      const applied = rules.applyMove(initialState, validMove);
      const resolution = rules.resolve(applied);
      const nextStatus = rules.evaluateStatus(resolution.nextState);
      const score = extractScore(resolution.nextState);
      const stars = calculateStars(resolution.nextState);

      // Assert
      expect(initialStatus).toBe(GameStatus.PLAYING);
      expect(hasMoves).toBe(true);
      expect(invalidAllowed).toBe(false);
      expect(validAllowed).toBe(true);
      expect(applied).not.toBe(initialState);
      expect(Array.isArray(resolution.events)).toBe(true);
      expect(Object.values(GameStatus)).toContain(nextStatus);
      expect(Number.isFinite(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(stars === undefined || (stars >= 0 && stars <= 3)).toBe(true);
    });
  });
});

# Change record: feat/frontend-pause-screen

Status: APPROVED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-11-30

## Spec and traceability
- Use cases: UC-001 (active match lifecycle), Screen 08 — Pausa (`docs/specs/screens/08-pausa.md`)
- Requirements: SUI-09 (pause halts match, resume/exit), SUI-10 (restart with confirmation), SUI-08 (path back to game selector), FIT-08 (timer stops during pause), SUI-04 (i18n via `docs/specs/screens/10-textos.md`)
- Visual references: Stitch `08a · Pausa — HexaBlock Suite` and `08b · Confirmación de Pausa — HexaBlock Suite`
- Business rules covered: Pause renders as an overlay dimming/hiding the match; resuming restores the match untouched; restart and exit always require confirmation; Settings opened from Pause returns to Pause; system back cancels an open confirmation dialog or resumes the match; the same overlay serves all four variants and any future variant without branching on `gameId`.

## Problem
Screens 01–07 and the shared board renderer are implemented, but there is no Pause overlay (`08-pausa.md`) yet. Currently `TemporaryMatchScreen` only has a plain Back button that leaves the match immediately without pausing, confirming restart/exit, or allowing access to Settings and returning to the paused match.

## Proposed design
Introduce a variant-agnostic Pause overlay pipeline across `application`, `adapters`, and `infrastructure` following the same StateHolder + Presenter + Controller + OutputStore pattern used by Settings (`02-ajustes.md`) and Outcome screens (`06`/`07`), and wire it into `CompositionRoot`, `TemporaryMatchScreen`, and `App.tsx` (including `SettingsEntryOrigin = 'PAUSE'` return navigation).

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `PauseConfirmationKind`, `PauseConfirmationDTO`, `PauseViewDTO` | Value Objects / DTOs | Application (`src/application/value-objects/pause.dto.ts`) | Framework-free view models describing pause visibility, game/level context, settings availability, and optional pending confirmation dialog. |
| `IPauseOutputPort` | Output Port (interface) | Application (`src/application/ports/output/IPauseOutputPort.ts`) | Declares intent to publish an updated `PauseViewDTO` to any UI subscriber. |
| `IPauseController` | Input Port (interface) | Application (`src/application/ports/IPauseController.ts`) | Exposes UI-facing pause intents (`open`, `resume`, `requestConfirmation`, `resolveConfirmation`, `openSettings`, `handleBack`), kept to 6 members for ISP. |
| `IPauseNavigationPort` | Output Port (interface) | Application (`src/application/ports/IPauseNavigationPort.ts`) | Declares navigation intents from Pause (`resume`, `restart`, `openSettings`, `exitToHome`) decoupled from React/router details. |
| `PauseOutputStore` | Class (Adapter / Observable Store) | Adapters (`src/adapters/state/PauseOutputStore.ts`) | Implements `IPauseOutputPort` over `ObservableViewStore<PauseViewDTO>` for reactive UI subscriptions. |
| `PauseStateHolder` | Class (State Holder) | Adapters (`src/adapters/presentation/PauseStateHolder.ts`) | Holds the immutable `PauseSnapshot` (`isOpen`, `gameId`, `levelNumber`, `canOpenSettings`, `pendingConfirmation`). |
| `IPausePresenter`, `PausePresenter` | Interface + Class (Presenter) | Adapters (`src/adapters/presentation/PausePresenter.ts`) | Transforms `PauseSnapshot` + `IGameModeCatalog` metadata into `PauseViewDTO` (including confirmation i18n keys) and publishes via `IPauseOutputPort`. |
| `PauseController` | Class (Controller) | Adapters (`src/adapters/presentation/PauseController.ts`) | Translates user intents into `PauseStateHolder` transitions, presenter updates, and `IPauseNavigationPort` calls, enforcing confirmation before restart/exit. |
| `PAUSE_TEXT_CATALOG` | i18n resource | Infrastructure (`src/infrastructure/i18n/pauseTranslations.ts`) | Provides Spanish and English strings for `pause.*` and `game.pause` from `docs/specs/screens/10-textos.md`, merged into `APP_TEXT_CATALOG`. |
| `PauseIcons` | SVG icon components | Infrastructure (`src/infrastructure/ui-icons/PauseIcons.tsx`) | Renders pause bars, play triangle, restart arrow, and warning triangle SVG icons matching Stitch `08a` and `08b`. |
| `PauseConfirmDialog` | React Native component | Infrastructure (`src/infrastructure/pause/PauseConfirmDialog.tsx`) | Renders the compact confirmation card (`PAU-06` / Stitch `08b`) with warning badge, title, message, Cancel and destructive Confirm buttons. |
| `PauseOverlay` | React Native component | Infrastructure (`src/infrastructure/pause/PauseOverlay.tsx`) | Renders the translucent backdrop + centered Pause modal card (`PAU-01`..`PAU-05` / Stitch `08a`), swapping to `PauseConfirmDialog` when `view.confirmation` is active and forwarding hardware back to `controller.handleBack()`. |

## Clean Architecture
- **Dependency directions (all inwards):**
  - `infrastructure/pause/*`, `App.tsx`, `TemporaryMatchScreen.tsx` → `application/ports` (`IPauseController`, `ITextCatalog`, `IThemeController`), `application/value-objects` (`PauseViewDTO`), `infrastructure/theme`, `infrastructure/ui`.
  - `adapters/presentation/Pause*`, `adapters/state/PauseOutputStore` → `application/ports`, `application/ports/output`, `application/value-objects`.
  - `application/**` imports zero adapters, zero infrastructure, and zero React/RN packages.
  - `adapters/**` imports zero infrastructure and zero React/RN packages (100% pure TypeScript testable in Node).
- **Ports declared and adapters:**
  - `IPauseOutputPort` → `PauseOutputStore`
  - `IPauseController` → `PauseController`
  - `IPauseNavigationPort` → wired in `App.tsx` (with no-op default in `CompositionRoot.ts`)
- **Wiring:** `CompositionRoot.ts` instantiates `PauseOutputStore`, `PauseStateHolder`, `PausePresenter`, and `PauseController`. `App.tsx` renders `PauseOverlay` above `TemporaryMatchScreen`, tracks `SettingsEntryOrigin` (`'HOME' | 'PAUSE'`) so `settingsNavigator.goBack()` returns directly to the paused match, and `TemporaryMatchScreen` exposes a Pause trigger button plus automatic pause when the app transitions to background/inactive (`AppState`).

## SOLID
- **SRP:** `PauseStateHolder` only stores pause state; `PausePresenter` only maps snapshot + mode catalog into `PauseViewDTO`; `PauseController` only handles user intent transitions and confirmation gating; `PauseOverlay` only renders the modal menu; `PauseConfirmDialog` only renders the confirmation step.
- **OCP:** Variant metadata (`nameKey`, `accentColor`) is read from `IGameModeCatalog` without branching on `gameId`. Confirmation copy and actions are resolved via keyed lookup maps (`Record<PauseConfirmationKind, ...>`) rather than `switch` chains. Adding a fifth variant requires zero changes to Pause files.
- **LSP:** Any `IPauseNavigationPort`, `IPauseOutputPort`, or `IPauseController` implementation can be substituted cleanly in tests or future match screens without altering contract expectations.
- **ISP:** Input intents (`IPauseController`), view output (`IPauseOutputPort`), and navigation side-effects (`IPauseNavigationPort`) are segregated into minimal single-purpose interfaces. `PauseOverlay` receives only `PauseViewDTO` and `IPauseController`.
- **DIP:** `PauseController` depends on `IPausePresenter` and `IPauseNavigationPort` abstractions; `PausePresenter` depends on `IPauseOutputPort` and `IGameModeCatalog`; `PauseOverlay` depends on `IPauseController`, `ITextCatalog`, and `IThemeController`. All concrete instances are wired in `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| **MVP / Observer (Output Port)** | View → `PauseOverlay`; Presenter → `PausePresenter`; Subject/Port → `PauseOutputStore` (`IPauseOutputPort`); Controller → `PauseController`. | Keeps `PauseOverlay` completely dumb (zero state machine or confirmation rules in React) and enables pure-Node unit tests of all pause transitions and back-button edge cases. | Storing `isPaused` and `confirmMode` in React `useState` inside `App.tsx` or `TemporaryMatchScreen` mixes navigation/confirmation rules into UI infrastructure and cannot be reused cleanly by Screen 09 (real match screen). |
| **Command / Action Dispatch Map** | Invoker → `PauseController`; Action map → `Record<PauseConfirmationKind, () => void>` + `Record<PauseConfirmationKind, ConfirmationCopy>`. | Decouples confirmation request (`RESTART` / `EXIT`) from execution while guaranteeing destructive actions never run unconfirmed. | Inline `if/else` in JSX callbacks duplicates confirmation logic across buttons and violates SRP/OCP. |

## Extensibility and infrastructure independence
- **To add a fifth variant:** Register its `GameModeDescriptor` in `GameModeRegistry` (`CompositionRoot`). Pause automatically displays its `nameKey`, `accentColor`, and optional `levelNumber`.
- **To adopt P-16 (mid-match save) later:** Only update `pause.exit_confirm` in `src/infrastructure/i18n/pauseTranslations.ts` (and optionally adjust the confirmation map if exit no longer needs confirmation).
- **Files that would NOT change when adding Screen 09 (Match) or a 5th variant:** `pause.dto.ts`, `IPauseController.ts`, `IPauseNavigationPort.ts`, `IPauseOutputPort.ts`, `PauseStateHolder.ts`, `PausePresenter.ts`, `PauseController.ts`, `PauseOutputStore.ts`, `PauseOverlay.tsx`, `PauseConfirmDialog.tsx`.
- **Infrastructure that can be swapped:** Replacing React Native `<Modal>` with a custom sheet or native navigation modal only touches `src/infrastructure/pause/*`; `application` and `adapters` remain untouched.

## Alternatives considered
1. **Reusing `SettingsLogoutDialog` directly for Pause confirmation:** Rejected — `SettingsLogoutDialog` is tightly scoped to Settings (`testID="settings-logout-dialog"`, no warning icon badge or dialog title matching Stitch `08b`). Building `PauseConfirmDialog` keeps each screen's UI decoupled while reusing shared theme tokens and `AppButton`.
2. **Navigating to a full-screen `PAUSE` route in `App.tsx`:** Rejected — `docs/specs/screens/08-pausa.md` explicitly requires Pause to render as an **overlay** on top of the active match, dimming/hiding the board so resuming restores the exact match state untouched.

## Test plan
| Spec element (flow / BR) | Test name (`should_..._when_...`) | Level |
| --- | --- | --- |
| PAU-01 title + context with level | `should_present_pause_title_mode_name_and_level_label_when_opened_for_level_match` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-01 context without level (Lines/Merge) | `should_omit_level_label_when_opened_for_direct_match` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-02 resume | `should_close_overlay_and_notify_navigation_when_resuming_match` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-03 + PAU-06 restart confirmation | `should_require_confirmation_before_restarting_and_restart_only_on_confirm` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-05 + PAU-06 exit confirmation | `should_require_confirmation_before_exiting_and_navigate_home_only_on_confirm` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-06 cancel confirmation | `should_return_to_pause_menu_without_navigating_when_canceling_confirmation` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-04 optional settings | `should_keep_pause_open_and_open_settings_when_settings_enabled` | unit (`test/adapters/presentation/pause.test.ts`) |
| PAU-04 settings disabled | `should_ignore_open_settings_when_settings_access_is_disabled` | unit (`test/adapters/presentation/pause.test.ts`) |
| System back behavior | `should_cancel_confirmation_first_or_resume_when_handling_back` | unit (`test/adapters/presentation/pause.test.ts`) |
| OCP / 5th variant | `should_present_custom_fifth_variant_metadata_without_mode_conditionals` | unit (`test/adapters/presentation/pause.test.ts`) |
| Overlay rendering & actions (08a) | `should_render_pause_overlay_elements_and_forward_actions_when_open` | UI (`test/infrastructure/pause/pause-overlay.test.tsx`) |
| Confirmation dialog rendering (08b) | `should_render_confirmation_dialog_and_forward_cancel_and_confirm_when_pending` | UI (`test/infrastructure/pause/pause-overlay.test.tsx`) |
| Settings button optionality | `should_hide_settings_button_when_can_open_settings_is_false` | UI (`test/infrastructure/pause/pause-overlay.test.tsx`) |
| i18n ES/EN switching | `should_render_spanish_and_english_labels_from_text_catalog` | UI (`test/infrastructure/pause/pause-overlay.test.tsx`) |
| Hidden when closed | `should_render_nothing_when_pause_overlay_is_closed` | UI (`test/infrastructure/pause/pause-overlay.test.tsx`) |

## Open questions for the team
1. **P-16 (mid-match save):** Per `08-pausa.md`, `pause.exit_confirm` currently assumes progress is lost on exit ("¿Salir al menú? Perderás el avance actual."). We will keep that copy until P-16 is decided.
2. **Auto-pause on background (`AppState`):** `08-pausa.md` recommends automatically opening Pause when the app moves to background. Proposal includes this in `TemporaryMatchScreen` (and later Screen 09) via an `AppState` listener. Confirm if you want it enabled now.

## Implementation notes
- Implemented framework-free pause view DTOs (`PauseConfirmationKind`, `PauseConfirmationDTO`, `PauseViewDTO`) and segregated ports (`IPauseOutputPort`, `IPauseController`, `IPauseNavigationPort`) in `src/application/`.
- Deviation from initial proposal: refined `IPauseController` from 8 methods down to 6 (`requestConfirmation(kind)` and `resolveConfirmation(confirmed)`) after the automated ISP gate (`solid-architecture.test.ts`, max 6 members per port) flagged the 8-member interface; this also improved OCP for future confirmed actions.
- Implemented `PauseOutputStore`, `PauseStateHolder`, `PausePresenter`, and `PauseController` in `src/adapters/`, keeping all pause transitions, confirmation gating, and back-button handling pure TypeScript.
- Implemented `PAUSE_TEXT_CATALOG` (ES/EN from `10-textos.md`), `PauseIcons`, `PauseConfirmDialog` (Stitch `08b`), and `PauseOverlay` (Stitch `08a`) in `src/infrastructure/`.
- Wired `PauseOutputStore` / `PauseController` into `CompositionRoot.ts`, added a Pause button + hardware-back + `AppState` background auto-pause trigger to `TemporaryMatchScreen.tsx`, and wired `PauseOverlay` + `SettingsEntryOrigin = 'PAUSE'` return navigation in `App.tsx` (also preserving `settingsOrigin` across Auth flows).

## Verification
- `npm run typecheck` (`tsc --noEmit`): 0 errors.
- `npm run lint` (`eslint .`): 0 errors, 0 warnings.
- `npx --no-install jest test/architecture`: 3/3 suites passed (61/61 tests — `layer-boundaries`, `solid-architecture`, `lsp-contracts`).
- `npm test` (`jest`): 45/45 suites passed (394/394 tests), including `test/adapters/presentation/pause.test.ts` (10 tests), `test/infrastructure/pause/pause-overlay.test.tsx` (6 tests, including backdrop outside-tap dismissal), and `test/infrastructure/temporary-match-screen.test.tsx` (4 tests).
- TDD red verification: both new Pause suites failed before implementation (`Cannot find module` / `PauseOutputStore is not a constructor`); automated ISP gate (`solid-architecture.test.ts`) caught an initial 8-member `IPauseController` and passed once refined to 6 members.

## AI usage
- Tool/model: Antigravity (Gemini 4 Neon).
- Prompts: Inspect remaining screen design plan, start Screen 08 (Pausa) on a dedicated branch (`feat/frontend-pause-screen`), inspect Stitch `08a` and `08b` mockups, write proposal, implement TDD tests and Clean Architecture / SOLID implementation across application, adapters, and infrastructure.
- Team modifications / decisions: Human approved the proposal (`Status: APPROVED`) including auto-pause on background (`AppState`) and current P-16 copy. Automated ISP architecture test caught `IPauseController` having 8 members, leading to a cleaner 6-member OCP-friendly interface.

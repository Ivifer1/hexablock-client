# Change record: feat/frontend-auth-screens

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-11-29

## Spec and traceability
- Use cases: UC-008 (integrated with UC-005, UC-006, UC-007)
- Requirements: FR-028, FR-029, C-004, C-008
- Business rules covered: BR-008-1 through BR-008-8
- Screen & text specs: `docs/specs/screens/03-login.md` (`LOG-01`–`LOG-08`), `docs/specs/screens/04-registro.md` (`REG-01`–`REG-08`), `docs/specs/screens/10-textos.md`

## Problem
Players could tap "Iniciar sesión" from Home (`UC-005`) or Settings (`UC-007`), but both entry points routed to no-op handlers because neither the Login (`03-login.md`) nor Register (`04-registro.md`) screens existed yet. The client needs a Clean Architecture, SOLID-compliant authentication presentation flow that reuses the app's design tokens (`LIGHT_THEME`/`DARK_THEME`, `SPACING`, `RADIUS`, `TYPOGRAPHY`, `BORDER_WIDTH`) and shared primary-menu UI primitives (`MenuScreenShell`, `AppButton`).

## Proposed design
Introduce application DTOs and segregated ports (`IAuthOutputPort`, `IAuthGatewayPort`, `IAuthNavigationPort`, `IAuthValidationPolicy`, `IAuthFormController`, `IAuthActionController`), implement adapter state/validation/presenter/controller/in-memory-gateway classes in `src/adapters/`, build modular auth UI components (`AuthScreen`, `AuthHeader`, `AuthTextField`, `AuthErrorBanner`, `AuthIcons`) in `src/infrastructure/` reusing `MenuScreenShell` and `AppButton`, and wire Home/Settings/Auth navigation in `CompositionRoot` and `App.tsx`.

| Type | Kind (class, interface, port, decorator…) | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `AuthViewDTO`, `AuthFieldErrorMap`, `AuthScreenMode`, `AuthEntryOrigin` | DTOs / Value Objects | Application | Carry plain view data for Login and Register without framework or adapter types |
| `IAuthOutputPort` | Output Port | Application | Deliver updated `AuthViewDTO` snapshots from adapters to UI |
| `IAuthGatewayPort` | Port | Application | Abstract login and registration backend calls and error taxonomy |
| `IAuthNavigationPort` | Port | Application | Abstract returning to the origin screen or continuing as guest |
| `IAuthValidationPolicy` | Strategy Port | Application | Encapsulate local field and form validation rules for Login and Register |
| `IAuthFormController`, `IAuthActionController` | Input Ports | Application | Segregate field-editing/visibility commands from submit/mode/navigation actions |
| `AuthOutputStore` | Output Store Adapter | Adapters | Observable `AuthViewDTO` store extending `ObservableViewStore` |
| `AuthStateHolder` | Presentation Adapter | Adapters | Hold mutable auth form snapshot shared between segregated controllers |
| `DefaultAuthValidationPolicy` | Strategy Adapter | Adapters | Implement configurable local format validation (non-empty, min length 8, confirm match) |
| `AuthPresenter` | Presenter Adapter | Adapters | Map `AuthSnapshot` to localized `AuthViewDTO` keys and submission state |
| `AuthFormController` | Controller Adapter | Adapters | Handle identifier/password/confirm edits, blur validation, and password visibility toggles |
| `AuthActionController` | Controller Adapter | Adapters | Handle submission lifecycle, double-submit guard, gateway error mapping, mode switch, guest, and back |
| `NoopAuthGateway` | Default Adapter | Adapters | Non-functional placeholder gateway returning `NETWORK` until backend HTTP integration |
| `AuthScreen` + `src/infrastructure/auth/*` + `AuthIcons.tsx` | React Native UI | Infrastructure | Render Login/Register forms reusing `MenuScreenShell`, `AppButton`, and theme tokens |
| `authTranslations.ts` | Infrastructure i18n | Infrastructure | Provide ES/EN translations for `common.error_*`, `login.*`, and `register.*` |

## Clean Architecture
- Dependency directions introduced: `infrastructure -> adapters -> application -> domain` (all pointing inwards).
- All ports (`IAuthOutputPort`, `IAuthGatewayPort`, `IAuthNavigationPort`, `IAuthValidationPolicy`, `IAuthFormController`, `IAuthActionController`) are declared in `src/application/ports/` and have ≤ 6 members.
- `AuthScreen` and `src/infrastructure/auth/*` depend only on `src/application/` ports/DTOs and `src/infrastructure/` UI/theme primitives; only `CompositionRoot.ts` imports concrete adapters.
- Wired in `src/infrastructure/CompositionRoot.ts` and `src/infrastructure/App.tsx`.

## SOLID
- **SRP:** Form editing (`AuthFormController`), submission/navigation (`AuthActionController`), validation (`DefaultAuthValidationPolicy`), state storage (`AuthStateHolder`), and view mapping (`AuthPresenter`) each have a single reason to change; UI is split into `AuthHeader`, `AuthTextField`, `AuthErrorBanner`, and `AuthScreen`.
- **OCP:** Local validation rules sit behind `IAuthValidationPolicy` (Strategy) so changing password length or adding email regex rules requires only a new policy implementation without editing `AuthFormController` or `AuthActionController`; backend transport sits behind `IAuthGatewayPort`.
- **LSP:** `NoopAuthGateway`, `DefaultAuthValidationPolicy`, and `AuthOutputStore` fulfill their port contracts completely without throwing `NotImplemented` and are verified in `test/architecture/lsp-contracts.test.ts`.
- **ISP:** Every port in `src/application/ports/` stays ≤ 6 members; form editing (`IAuthFormController`) is separated from submission/navigation (`IAuthActionController`), and `AuthOutputStore` implements only `IAuthOutputPort`.
- **DIP:** Controllers and UI depend strictly on abstractions injected via `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | Strategy → `IAuthValidationPolicy`; Concrete → `DefaultAuthValidationPolicy`; Context → `AuthFormController`, `AuthActionController` | Allows swapping password/identifier rules (P-20) without touching controllers | Hardcoding `if (password.length < 8)` inside controllers/UI; rejected because it violates OCP and SRP |
| Observer | Subject → `AuthOutputStore`; Observers → `App.tsx` | Pushes `AuthViewDTO` updates reactively to the screen | Local `useState` for business/auth state inside `AuthScreen`; rejected because it violates Clean Architecture and prevents isolated adapter testing |
| Adapter / Port | Port → `IAuthGatewayPort`; Adapter → `NoopAuthGateway` (future HTTP adapter) | Decouples auth flow from network/backend transport and leaves integration ready without faking auth | Direct `fetch` inside controllers/UI; rejected because it breaks DIP and deterministic testing |

## Extensibility and infrastructure independence
- To connect the real backend API, implement `IAuthGatewayPort` (e.g. `HttpAuthGateway`) and inject it via `CompositionRootOptions.authGateway`.
- To adjust password rules or add email validation (P-20), implement `IAuthValidationPolicy` and inject it via `CompositionRootOptions.authValidationPolicy`.
- Files that would NOT change: `AuthFormController.ts`, `AuthActionController.ts`, `AuthPresenter.ts`, `AuthScreen.tsx`, and all generic engine files (`src/domain/**`).

## Alternatives considered
- **Two completely separate screens with duplicated shell/form state (`LoginScreen` + `RegisterScreen`):** Rejected because Login and Register share the same `MenuScreenShell`, header, identifier/password fields, submission lock, and error presentation; using a single mode-driven `AuthScreen` with focused subcomponents (`AuthHeader`, `AuthTextField`, `AuthErrorBanner`) eliminates duplication while keeping every component small and cohesive.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level (unit / integration / e2e / UI) |
| --- | --- | --- |
| Main flow, BR-008-2 | `should_disable_submit_when_fields_are_empty_and_login_when_valid` | Unit (`auth-presentation.test.ts`) |
| BR-008-1 | `should_toggle_password_visibility_independently_when_requested` | Unit (`auth-presentation.test.ts`) |
| E1, BR-008-5 | `should_validate_empty_short_and_mismatch_fields_when_registering` | Unit (`auth-presentation.test.ts`) |
| BR-008-2 (double submit) | `should_lock_form_and_ignore_duplicate_submit_while_submitting` | Unit (`auth-presentation.test.ts`) |
| E2, E4, BR-008-3, BR-008-4 | `should_map_login_gateway_errors_without_blocking_guest_action` | Unit (`auth-presentation.test.ts`) |
| A2, E3, BR-008-6 | `should_preserve_typed_fields_when_register_returns_account_exists` | Unit (`auth-presentation.test.ts`) |
| A4, BR-008-7 | `should_return_to_login_from_register_and_to_origin_from_login_when_going_back` | Unit (`auth-presentation.test.ts`) |
| Composition wiring | `should_wire_auth_controllers_with_noop_gateway_and_allow_custom_gateway_injection` | Integration (`composition-root.test.ts`) |
| LSP contracts | `AuthOutputStore`, `DefaultAuthValidationPolicy`, `NoopAuthGateway` | Architecture (`lsp-contracts.test.ts`) |
| UI Login/Register/Guest/Errors/Back | `auth-screen.test.tsx` | UI (`auth-screen.test.tsx`) |

## Open questions for the team
- Confirm human approval of `UC-008-authenticate-player.md` (`Draft` → `Approved`) and this change record (`Status: PROPOSED` → `Status: APPROVED`).
- Resolve `P-20`: whether Register splits identifier into username + email, final password rules, and whether Register auto-logs in to Home (current) or returns to Login with `register.success`.

## Implementation notes
- Kept backend auth decoupled behind `IAuthGatewayPort` with `ToggleableAuthGateway` routing between `NoopAuthGateway` (default OFF, showing network error) and `MockAuthGateway` (toggled via an optional bottom-right dev switch `mockModeController` so the team can preview authenticated Home and Settings states without faking production auth).
- Extracted `AppLogo` in `src/infrastructure/ui/AppLogo.tsx` as a single source of truth shared by `HomeHeader`, `AuthScreen`, and `AppLoadingScreen` so replacing the suite mark propagates automatically across screens.
- Added `centerBody` to `MenuScreenShell` so `AuthScreen` centers the brand + form module cleanly while keeping scroll support on small viewports.
- Added `AppLoadingScreen` (`900ms` boot transition) and updated `app.json` + `assets/splash-icon.png` so the HexaBlock logo displays during app launch (including in Expo Go).
- Added localized placeholders (`jugador@correo.com` / `player@email.com`) and wired keyboard `onSubmitEditing` directly to `actionController.submit()` so empty-field submission from the keyboard displays `common.error_empty` per `03-login.md`.

## Verification
- `npm run typecheck` — clean (`tsc --noEmit`).
- `npm run lint` — 0 errors, 0 warnings.
- `npm run test:arch` — 3/3 suites, 60/60 tests passed.
- `npm test -- --runInBand --testPathIgnorePatterns=test/architecture` — 14/14 suites, 130/130 tests passed (17/17 suites, 190/190 tests total).

## AI usage
- Tool & model: Antigravity (Google) with Gemini 4 Neon.
- Prompts: Implement Login/Register screens with SOLID & design tokens, keep auth non-functional ready for backend integration, center module with shared single-source-of-truth logo above, add localized placeholders without `ej.`, add optional bottom-right mock login toggle defaulting to OFF, display app logo while loading, audit against `03-login.md`, and open PR to `dev`.
- Team modifications & AI anomalies caught: (1) Team redirected initial `InMemoryAuthGateway` to stay non-functional by default (`NoopAuthGateway`) with an optional toggleable `MockAuthGateway` (`ToggleableAuthGateway`) for UI preview; (2) Team caught that `splash-icon.png` alone does not render in Expo Go because `initializeHome()` was synchronous, leading to `AppLoadingScreen` with `AppLogo`; (3) React 19 ESLint rules caught `setState` inside `useEffect` (replaced with `useSyncExternalStore`) and `useRef().current` during render in `AppLoadingScreen` (replaced with `useState` lazy initializer); (4) Spec audit against `03-login.md` caught `onSubmitEditing` skipping validation when fields were empty.

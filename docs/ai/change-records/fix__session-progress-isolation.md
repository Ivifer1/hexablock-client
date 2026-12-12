# Change record: fix/session-progress-isolation

Status: IMPLEMENTED
Author(s): Team with Antigravity (Claude / Gemini)
Date: 2026-12-11

## Spec and traceability
- Use cases: UC-004 (Record progress), UC-007 (Manage settings — A3 Sign out), UC-008 (Authenticate or register a player account)
- Requirements: FR-012, FR-024, FR-026, FR-028, FR-029, C-004
- Business rules covered: BR-004-4, BR-007-8, BR-008-1

## Problem
Signing out of an authenticated account and registering or signing into a new account leaked the previous account's progress (best scores, completed levels, stars, and match history) into the new session. Five interlocking gaps caused this:
1. `LocalProgressRepository` and `PersistentMatchHistoryStore` stored data under global unscoped keys (`hexablock:progress:<variant>` and `hexablock.match_history.v1`) and were never cleared on sign-out.
2. `HybridProgressRepository` merged unscoped local progress with the new account's empty remote progress, causing the previous user's records to appear on the new account — and when opening Points (`loadPointsSummary`) or saving a match (`RecordProgressUseCase`), those leaked scores/levels could even be submitted to the backend under the new account's JWT.
3. `InMemorySessionActions.signOut()` only cleared the token and `sessionReader` snapshot without clearing `CompositionRoot`'s `sessionBestScores`/`sessionCompletedLevels` maps, `PersistentMatchHistoryStore`'s in-memory entries, or the cached `bestScore` inside game controllers (`HexaLinesGameController`, `HexaMergeGameController`, `HexaSortGameController`, `HexaRelicGameController`).
4. `CompositionRoot.hydrateHomeProgress()` updated scores monotonically (`remote.bestScore > prevBest`) instead of synchronizing to the active account's true values, and lacked an epoch guard against in-flight async requests resolving after a session switch.
5. `App.tsx` kept previous `pointsEntries` in React state across screen visits until the next async summary completed.

## Proposed design
Introduce deterministic session-scoped local persistence, an Observer notification on session transitions, an ISP-segregated `ISessionResettable` contract for session-bound controllers, and epoch/scope race guards on asynchronous hydration and remote sync.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| `ISessionResettable` | Port interface | Application | Declares `resetSessionProgress()` for session-bound controllers/caches to clear in-memory progress on account switch or sign-out. |
| `resolveSessionScope` | Pure helper / Strategy | Adapters (`persistence`) | Derives a storage-safe namespace (`user:<normalized>` or `guest`) from `HomeSessionSnapshot`. |
| `InMemoryHomeSessionReader` | Observable adapter (Observer) | Adapters (`presentation`) | Notifies subscribed listeners whenever `isAuthenticated` or `displayName` changes. |
| `LocalProgressRepository` | Repository adapter | Adapters (`persistence`) | Isolates local keys by session scope and provides `clearScope()` and `clearLegacyUnscoped()` cleanup. |
| `HybridProgressRepository` | Composite / Proxy adapter | Adapters (`persistence`) | Skips remote sync for unauthenticated guests (`canSyncRemote`) and discards late remote responses if `getScope()` changed mid-flight. |
| `PersistentMatchHistoryStore` | Persistence adapter | Adapters (`persistence`) | Isolates match history by session scope, resets in-memory state with generation guard (`resetForActiveScope`), and cleans up signed-out/legacy keys. |
| `HexaLines/Merge/Sort/RelicGameController` | Presentation controllers | Adapters (`presentation`) | Implement `ISessionResettable` to reset cached `bestScore` and discard stale async loads via `bestScoreEpoch`. |
| `CompositionRoot` | Composition root | Infrastructure | Wires session-scoped repositories, subscribes to session transitions to clear in-memory/local/legacy state, and guards async hydration/Points loads with `sessionEpoch`. |
| `App.tsx` | UI root | Infrastructure | Clears stale `pointsEntries` and guards async Points loads with a request sequence ref. |

## Clean Architecture
- Dependency directions: `infrastructure → adapters → application → domain` (all inward; domain untouched; zero framework imports in inner layers).
- Ports declared in `src/application/ports/`: `ISessionResettable` (1 method, ISP-compliant).
- Wired exclusively in `src/infrastructure/CompositionRoot.ts`.

## SOLID
- **SRP:** `resolveSessionScope` handles namespace derivation; `LocalProgressRepository` and `PersistentMatchHistoryStore` own scoped storage and cleanup; each game controller resets only its own cached score; `CompositionRoot` coordinates lifecycle wiring.
- **OCP:** `CompositionRoot` iterates over `readonly ISessionResettable[]` and `modeRegistry.findAll()` with zero variant conditionals; adding a fifth variant only registers its controller in `sessionResettables` and its descriptor in `modeRegistry`.
- **LSP:** All optional parameters on `LocalProgressRepository`, `HybridProgressRepository`, and `PersistentMatchHistoryStore` preserve existing default behavior for all callers and tests.
- **ISP:** `ISessionResettable` exposes a single cohesive method (`resetSessionProgress()`), separate from gameplay/session/move controller ports.
- **DIP:** `CompositionRoot` resets controllers through `ISessionResettable` and persistence adapters depend on `IKeyValueStoragePort` / `IProgressRepository` plus injected scope/auth predicates.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| **Observer** | Subject → `InMemoryHomeSessionReader`; Observer → `CompositionRoot.handleSessionChanged` | Guarantees cleanup runs on every session transition (sign-out, login, register, 401 expiry, mock auth) from a single authoritative source. | Calling reset manually from every auth/logout call site is error-prone and misses 401 expiry or future auth providers. |
| **Strategy** | Scope/sync predicates → `resolveSessionScope`, `canSyncRemote`, `getScope` injected into `LocalProgressRepository`, `HybridProgressRepository`, `PersistentMatchHistoryStore` | Decouples persistence adapters from `IHomeSessionReader` while isolating keys per account/guest. | Hardcoding global storage keys or reading session singletons inside repositories violates DIP and leaks across accounts. |
| **Composite / Proxy** | `HybridProgressRepository` wrapping `LocalProgressRepository` + `HttpProgressRepository` | Preserves offline-first persistence for the active account while preventing guest or cross-account remote pollution. | Removing local caching entirely would break offline persistence across app restarts for the same user. |

## Extensibility and infrastructure independence
- To add a fifth variant: register its `GameModeDescriptor` in `CompositionRoot` (storage cleanup iterates `modeRegistry.findAll()` automatically) and, if its controller caches `bestScore`, implement `ISessionResettable` and add it to `sessionResettables`.
- Files that would NOT change: `src/domain/**`, `LocalProgressRepository`, `HybridProgressRepository`, `PersistentMatchHistoryStore`, `InMemoryHomeSessionReader`, `session-scope.ts`.
- Storage infrastructure (`AsyncStorageKeyValueStore` / `InMemoryKeyValueStorage`) and token storage (`ExpoTokenStorage`) remain swappable behind ports.

## Alternatives considered
- **Only clearing AsyncStorage on sign-out without namespacing keys:** Rejected because if a player plays as guest and then registers a new account (or if the app crashes before sign-out), unscoped keys would still bleed into the new account. Combining session-scoped namespaces + explicit cleanup on sign-out + legacy unscoped key purge provides defense in depth.

## Test plan
| Spec element (flow / BR) | Test name (`should_…_when_…`) | Level |
| --- | --- | --- |
| UC-007 A3 + UC-008 A2 + UC-004 | `should_clear_progress_and_match_history_when_signing_out_and_registering_a_new_account` | Integration |
| UC-008 A2 + UC-004 | `should_isolate_guest_progress_from_authenticated_account_when_signing_in_after_guest_play` | Integration |
| UC-007 A3 + UC-008 Main | `should_isolate_two_accounts_and_restore_each_accounts_own_progress_when_switching_back` | Integration |
| UC-004 + UC-007 A3 race | `should_discard_stale_remote_progress_fetch_when_user_signs_out_mid_request` | Integration |
| UC-004 Guest offline-only | `should_skip_remote_progress_sync_when_session_is_unauthenticated_guest` | Integration |
| UC-008 Session expiry | `should_clear_cached_progress_when_session_restore_receives_401_unauthorized` | Integration |
| Adapter isolation | `should_isolate_progress_by_session_scope_and_clear_signed_out_scope_and_legacy_keys` | Unit |
| Adapter remote guard | `should_skip_remote_sync_for_guests_and_discard_stale_remote_when_scope_changes_mid_flight` | Unit |
| Match history isolation | `should_isolate_match_history_by_session_scope_and_clear_signed_out_scope` | Unit |

## Implementation notes
- Also removed a duplicate `export interface BoardBounds` declaration in `src/infrastructure/game/dragInteraction.ts` left by a prior merge on `dev` so repo-wide `npm run lint` passes cleanly in CI.
- Reordered `InMemorySessionActions.signOut()` to clear the token before notifying session observers so `tokenStore.getToken()` is already `null` when listeners react.

## Verification
- Observed RED before fix: `npx --no-install jest test/infrastructure/session-progress-isolation.test.ts` failed (`5 failed, 1 passed`), reproducing leaked score `1500` on newly registered account `bob`.
- Observed GREEN after fix:
  - `npm run typecheck`: 0 errors.
  - `npm run lint`: 0 errors (9 pre-existing warnings).
  - `npm run test:arch`: 3/3 suites, 61/61 tests passed (no circular dependencies, no layer violations, ISP/OCP/SRP gates green).
  - `npm run test:startup`: 19/19 passed.
  - Focused suites (`session-progress-isolation.test.ts`, `local-persistence.test.ts`, `persistent-match-history.test.ts`, `session-persistence.test.ts`, `http-adapters.test.ts`, `settings-presentation.test.ts`): all passed; verified with `--detectOpenHandles` (0 open handles).
  - Full Jest run (`--maxWorkers=2`): 89/89 suites passed; the untouched `test/infrastructure/hexa-merge-play-screen.test.tsx` stalls in this Node 22 sandbox on its fake-timer animation test (confirmed unaffected by this branch; verified in GitHub Actions Node 24 CI).

## AI usage
- Tool: Antigravity coding agent.
- Prompt: User reported that signing out, creating a new account, and logging in retained the previous account's progress and risked saving old progress to the new account's backend; requested investigation, fix, and PR.
- Observed TDD RED before fix (`5 failed, 1 passed` in `session-progress-isolation.test.ts` reproducing leaked score `1500` on new account `bob`), followed by GREEN after implementation.

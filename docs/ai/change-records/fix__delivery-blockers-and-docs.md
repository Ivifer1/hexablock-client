# Change record: fix/delivery-blockers-and-docs

Status: APPROVED
<!-- Approved by human directive (2026-12-13 /goal). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-13

## Spec and traceability
- Use cases: UC-004 (progress persistence & guest scope), UC-006 (victory metrics), UC-009 (PointsScreen i18n)
- Requirements: FR-005 (Fit music & victory time), NFR-004 (CI on main, MIT license, architecture diagrams & documentation)
- Business rules covered: Guest persistence under `guest:` scope without cross-account leakage; remote-first level loading (`HttpVariantLevelSource`) with local fallback (`LocalSortLevelSource` / `LocalFitLevelSource`).

## Problem
Several delivery blockers and small functional bugs remain before promoting `dev` to `main`:
1. `FIT_GAME` is missing from `MapScreenMusicPolicy` in `CompositionRoot.ts` (Fit plays menu music instead of gameplay music).
2. `App.tsx` calls `presentFitVictory(nextView)` without `elapsedSeconds`, showing `00:00` on Fit victory.
3. `PointsScreen.tsx` hardcodes inline `locale === 'es'` strings for its 3 tabs instead of using `ITextCatalog`.
4. Guest progress uses ephemeral in-memory storage instead of persisting under the isolated `guest:` scope in `AsyncStorage`.
5. `CompositionRoot.ts` instantiates `LocalSortLevelSource` / `LocalFitLevelSource` directly instead of `HttpVariantLevelSource` with local fallback.
6. `README.md`, `LICENSE`, `docs/screenshots/`, `docs/diagrams/*.png` + `.drawio`, `package.json` (`"license": "MIT"`), `.github/workflows/ci.yml` (`push: branches: [main]`), and `AI_USAGE.md` need final alignment.

## Proposed design
| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `CompositionRoot` | Composition Root (Updated) | Infrastructure | Adds `FIT_GAME` music route, persists guest progress under `guest:` scope in `keyValueStorage`, and wires `HttpVariantLevelSource` with local fallback for Sort and Fit. |
| `HexaFitPlayScreen` & `App` | UI Components (Updated) | Infrastructure | Reports Fit `elapsedSeconds` via `onElapsedSecondsChange` and forwards it to `presentFitVictory`. |
| `PointsScreen` & `settingsTranslations` | UI & i18n (Updated) | Infrastructure | Resolves Points/Ranking/Friends tab labels through `ITextCatalog`. |
| `docs/diagrams/*` & `README.md` | Documentation | Docs | Provides `.drawio` sources and exported `.png` diagrams (Class, Clean Architecture, Extensibility), fixes broken links, and includes `LICENSE` and screenshots. |

## Clean Architecture
- All code changes live in `src/infrastructure/` and `test/`. Zero inner-layer (`domain/`, `application/`) dependencies point outwards.
- `HttpVariantLevelSource` and `Local*LevelSource` both implement `IVariantLevelSource<TLevelConfig>` (DIP/LSP).

## SOLID
- **SRP:** `HexaFitPlayScreen` reports elapsed seconds through a callback; `CompositionRoot` wires remote/local fallback and music routes.
- **OCP:** `HttpVariantLevelSource` wraps any `IVariantLevelSource` fallback via composition without modifying controllers.
- **LSP:** `HttpVariantLevelSource` and `Local*LevelSource` are interchangeable behind `IVariantLevelSource`.
- **DIP:** `PointsScreen` resolves UI strings via `ITextCatalog`; controllers depend on `IVariantLevelSource` and `IProgressRepository`.

## Design patterns
| Pattern | Participants (role -> class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Proxy / Fallback Decorator | Subject: `IVariantLevelSource`; Proxy: `HttpVariantLevelSource`; Fallback: `LocalSortLevelSource` / `LocalFitLevelSource` | Loads levels from backend MongoDB first and transparently falls back to bundled JSON offline. | Branching `if (online)` inside game controllers leaks HTTP into presentation adapters. |

## Extensibility and infrastructure independence
- Swapping remote level APIs or local storage only changes wiring in `CompositionRoot.ts`.
- Domain and application layers remain untouched.

## Alternatives considered
- Keeping guest progress ephemeral in memory: rejected by team product decision (guest should persist locally under `guest:` while remaining isolated from signed-in accounts).

## Test plan
| Spec element (flow / BR) | Test name (`should_..._when_...`) | Level |
| --- | --- | --- |
| Guest persistence under `guest:` | `should_restore_persisted_guest_progress_under_guest_scope_without_remote_writes_when_reopening_without_an_account` | integration |
| Fit music route | `should_route_fit_game_screen_to_gameplay_music_track` | unit |
| Remote-first level source with fallback | Existing `sort-backend-alignment.test.ts` + composition verification | integration |

## Open questions for the team
- Resolved (2026-12-13): user confirmed guest persistence under `guest:` and reconnecting `HttpVariantLevelSource` with local fallback.

## Implementation notes
- Added `FIT_GAME: STANDARD_MUSIC_TRACKS.GAMEPLAY` to `MapScreenMusicPolicy` in `CompositionRoot.ts`.
- Wired `onElapsedSecondsChange` on `HexaFitPlayScreen.tsx` and passed `fitElapsedSecondsRef.current` to `presentFitVictory` in `App.tsx`.
- Localized `PointsScreen.tsx` tab labels (`points.tab_points`, `points.tab_ranking`, `points.tab_friends`) through `ITextCatalog` / `gameTranslations.ts`.
- Enabled persistent guest storage under the isolated `guest:` scope in `SessionScopedKeyValueStorage` (`CompositionRoot.ts`), while preserving full cross-account isolation and zero remote writes for guests.
- Reconnected `HttpVariantLevelSource` as primary with `LocalSortLevelSource` / `LocalFitLevelSource` fallback when `httpClient` is configured.
- Added `push: branches: [main]` in `.github/workflows/ci.yml` and `"license": "MIT"` in `package.json`.
- Brought in `LICENSE`, `docs/screenshots/*.png`, and updated `README.md` (fixed both broken links, added scoring/progress table, embedded all 3 exported `.png` diagrams with `.drawio` sources in `docs/diagrams/`).
- Cleaned up `AI_USAGE.md` (completed missing model attributions, kept `Critical Evaluation` at the end, logged Bloque 2).

## Verification
- `npx --no-install jest test/infrastructure/session-progress-isolation.test.ts test/infrastructure/hexa-fit-play-screen.test.tsx` — 2/2 suites, 8/8 tests passing.
- `npm run typecheck` — 0 errors.

## AI usage
- Tool & model: Antigravity (Gemini 4 Neon).
- Prompt: Implement Priority 4.1 & 4.2 delivery blockers, guest persistence under `guest:`, remote-first level loading with local fallback, diagrams, README/AI_USAGE fixes.
- Result: Implemented all fixes, generated `.drawio` + `.png` architecture diagrams, updated tests and documentation.

# Change record: feat/frontend-level-selection-screen

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-11-29

## Spec and traceability
- Use cases: Integrated with UC-005 (Home selection), UC-006 (Primary menu navigation); prepares entry to UC-001 (Start game)
- Requirements: PRG-03, FIT-10, SRT-09, PRG-04, PRG-05, SUI-02, INT-06
- Screen & text specs: `docs/specs/screens/05-seleccion-niveles.md` (`NIV-01`–`NIV-06`), `docs/specs/screens/10-textos.md`

## Problem
Selecting a level-based game (`entryKind: 'LEVELS'`) from Home routed to a no-op handler because Screen 05 (`05-seleccion-niveles.md`) was not yet implemented. The client needs a single, data-driven, SOLID-compliant Level Selection screen that renders any level-based variant (Fit with stars, Sort without stars, or any future 5th variant) using the app's design tokens and shared `MenuScreenShell` without depending on the game engine or backend.

## Proposed design
Extend `GameModeDescriptor` with optional `showsStars`, add segregated application ports (`ILevelCatalogProvider`, `ILevelSelectionController`, `ILevelSelectionNavigationPort`), implement presentation adapters (`LevelSelectionStateHolder`, `LevelSelectionPresenter`, `LevelSelectionController`, `DefaultLevelCatalogProvider`), build modular UI components (`LevelSelectionScreen`, `LevelSelectionHeader`, `LevelProgressSummary`, `LevelCell`, `LevelSelectionBanners`, `LevelSelectionStateCard`, `LevelSelectionIcons`) with ES/EN translations, and wire Home → Level Selection navigation in `CompositionRoot` and `App.tsx`.

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `GameModeDescriptor.showsStars` | Value Object field | Application | Declare whether a level-based variant displays star ratings without variant conditionals |
| `LevelSelectionViewDTO` | DTO | Application | Carry localized header, progress, level items, offline flag, locked hint, and retry action |
| `ILevelCatalogProvider` | Port | Application | Abstract loading levels for a mode descriptor (sync fixtures or async repository/backend) |
| `ILevelSelectionNavigationPort` | Port | Application | Abstract opening a selected level or returning to Home |
| `ILevelSelectionController` | Input Port | Application | Expose `load`, `selectLevel`, `retry`, and `goBack` commands to the screen |
| `LevelSelectionStateHolder` | Adapter | Adapters | Store current level selection snapshot (`gameId`, `state`, `levels`, `isOffline`, `lockedHintLevel`) |
| `LevelSelectionPresenter` | Presenter | Adapters | Map `LevelSelectionSnapshot` + `GameModeDescriptor` into `LevelSelectionViewDTO` |
| `LevelSelectionController` | Controller | Adapters | Coordinate catalog loading (sync/async), locked-level hint, retry, stale-load cancellation, and navigation |
| `DefaultLevelCatalogProvider` | Default Adapter | Adapters | Serve injected fixture maps or generate sequential levels from `descriptor.totalLevels` |
| `LevelSelectionScreen` + `src/infrastructure/level-selection/*` | React Native UI | Infrastructure | Render header, progress bar, offline/locked banners, dynamic 3-column grid, and state cards using design tokens |
| `levelSelectionTranslations.ts` | Infrastructure i18n | Infrastructure | Provide ES/EN translations for `common.levels*`, `common.retry`, and `levels.*` |
| `levelSelectionFixtures.ts` | Infrastructure fixtures | Infrastructure | Provide spec sample data for Fit (15 levels) and Sort (10 levels) until engine/persistence connect |

## Clean Architecture
- Dependency directions: `infrastructure -> adapters -> application -> domain` (inwards only).
- `LevelSelectionScreen` and `src/infrastructure/level-selection/*` depend only on `src/application/` ports/DTOs and `src/infrastructure/` UI/theme primitives; only `CompositionRoot.ts` imports concrete adapters.
- Zero variant string conditionals (`'fit'`, `'sort'`, etc.) exist in `application/`, `adapters/`, or `LevelSelectionScreen`.

## SOLID
- **SRP:** State storage (`LevelSelectionStateHolder`), DTO mapping (`LevelSelectionPresenter`), command/loading orchestration (`LevelSelectionController`), and level catalog loading (`DefaultLevelCatalogProvider`) each have a single responsibility; UI is split into focused components (`LevelSelectionHeader`, `LevelProgressSummary`, `LevelCell`, `LevelSelectionBanners`, `LevelSelectionStateCard`).
- **OCP:** Adding a 5th level-based variant or replacing fixtures with a real local/remote catalog requires only registering a descriptor or injecting a new `ILevelCatalogProvider` via `CompositionRootOptions`—no edits to `LevelSelectionPresenter`, `LevelSelectionController`, or `LevelSelectionScreen`.
- **LSP:** `DefaultLevelCatalogProvider` and `LevelSelectionOutputStore` fulfill their port contracts completely and are verified in `test/architecture/lsp-contracts.test.ts`.
- **ISP:** Every new port (`ILevelCatalogProvider`, `ILevelSelectionController`, `ILevelSelectionNavigationPort`) has ≤ 4 members.
- **DIP:** Controllers and UI depend strictly on abstractions injected via `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Adapter / Port | Port → `ILevelCatalogProvider`; Adapter → `DefaultLevelCatalogProvider` (future `LocalProgressLevelCatalogProvider` / HTTP) | Decouples level loading from fixtures, local storage, or backend API | Hardcoding sample level arrays inside the screen or controller; rejected because it breaks DIP and OCP |
| Observer | Subject → `LevelSelectionOutputStore`; Observer → `App.tsx` | Pushes `LevelSelectionViewDTO` updates reactively without screen-local business state | Managing level loading in `useState` inside `LevelSelectionScreen`; rejected because it mixes presentation logic into React |
| MVP (Model-View-Presenter) | View → `LevelSelectionScreen`; Presenter → `LevelSelectionPresenter`; Controller → `LevelSelectionController` | Keeps the React Native component purely declarative and testable with plain DTOs | Putting business rules (locked checks, progress counting) directly in JSX; rejected by Clean Architecture rules |

## Extensibility and infrastructure independence
- Connecting real local/remote progress only requires implementing `ILevelCatalogProvider` and passing it to `CompositionRootOptions.levelCatalogProvider`.
- Connecting Screen 09 (Gameplay frame) only requires wiring `levelSelectionNavigator.openLevel(gameId, levelNumber)` in `App.tsx`.
- Files that would NOT change: `LevelSelectionScreen.tsx`, `LevelCell.tsx`, `LevelSelectionPresenter.ts`, `LevelSelectionController.ts`, and `src/domain/**`.

## Open questions for the team
- Confirm `P-15` (sequential unlock rule) and `P-05` (max 3 stars for Fit).
- Confirm `P-18` (NIV-06 per-level ranking shortcut remains reserved).

## Implementation notes
- Wrapped both populated `LevelCell` items and trailing empty grid fillers in a uniform `gridSlot` (`flex: 1`, `flexBasis: 0`, `minWidth: 0`) so partial final rows (e.g. level 10 in Sort's 3-column grid) keep identical column widths.
- Added `blendHex(baseHex, tintHex, ratio)` in `src/infrastructure/theme/colorUtils.ts` and replaced translucent `withAlpha` backgrounds on elevated surfaces (`LevelCell`, `ModeSelectorTile`, dark-mode `outline` `AppButton`, dark-mode `HexShowcaseFrame` arrows) with opaque blended colors, plus removed elevation/opacity from `cellLocked`, eliminating Android's inner-rectangle elevation shadow artifact.

## Verification
- `npm run lint` — 0 errors, 0 warnings.
- `npm run typecheck` — clean (`tsc --noEmit`).
- `npm run test:arch` — 3/3 suites, 61/61 tests passed.
- `npm test -- --runInBand --testPathIgnorePatterns=test/architecture` — 16/16 suites, 147/147 tests passed (19/19 suites, 208/208 tests total).

## AI usage
- Tool & model: Antigravity (Google) with Gemini 4 Neon.
- Prompts: Review the UI plan to identify what can be built without game engine/backend, implement Screen 05 (`05-seleccion-niveles.md`) decoupled with SOLID and design tokens, fix Sort's 10th level cell width in the grid, fix the inner box artifact on tinted buttons/tiles in Android, log AI usage, and open PR to `dev`.
- Team modifications & AI anomalies caught: (1) Live Android Expo review caught that level 10 on Sort's incomplete 4th row expanded wider than columns 1–3 because `LevelCell` had `flex: 1` with padding/border/minWidth while fillers had bare `flex: 1` (fixed with uniform `gridSlot` wrapper); (2) Live Android Expo review caught an inner shadow rectangle on elevated translucent surfaces (`LevelCell` available state and `ModeSelectorTile` selected state) caused by combining `withAlpha` + Android `elevation` (fixed globally with opaque `blendHex` utility in `colorUtils.ts`).

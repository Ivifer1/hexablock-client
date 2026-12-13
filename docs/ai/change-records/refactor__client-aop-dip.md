# Change record: refactor/client-aop-dip

Status: APPROVED
<!-- Approved by human directive (2026-12-13 /goal). -->
Author(s): Sebastian with Antigravity (Gemini 4 Neon)
Date: 2026-12-13

## Spec and traceability
- Use cases: UC-003 (Undo/Redo), UC-004 (Record Progress), UC-001/UC-002 (Gameplay controllers)
- Requirements: NFR-002 (Clean Architecture dependency rule), NFR-003 (AOP without libraries), C-003 (infrastructure independence — injectable clock)

## Problem
1. `UndoRedoUseCase` and `RecordProgressUseCase` are instantiated directly in gameplay controllers without being wrapped by `StandardUseCaseAspectPipeline`.
2. Three endless-mode controllers (`HexaLinesGameController`, `HexaMergeGameController`, `HexaRelicGameController`) pass a synthetic `status: GameStatus.LOST` hack mid-game to bypass `RecordProgressUseCase`'s `PLAYING` guard.
3. `HexaLinesGameController`, `HexaMergeGameController`, and `HexaSortGameController` call `new Date().toISOString()` directly instead of using an injected `IClockPort`.
4. `IMergeGamePlayController` exposes domain enum `HexDirection` in its public port signature instead of an application DTO (`MergeSlideDirectionDTO`).
5. `CompositionRoot.ts` has 4 `import/no-duplicates` ESLint warnings, and `eslint.config.js` does not yet block `'react-native-*'` wildcard packages in inner layers.

## Proposed design
| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `RecordProgressUseCase` | Use Case (Updated) | Application | Accepts explicit `isCheckpoint?: boolean` for mid-game endless high-score checkpoints while preserving `PLAYING` rejection for standard calls and `BR-004-3` level completion guards. |
| `MergeSlideDirectionDTO` | DTO Type | Application | Decouples `IMergeGamePlayController` from domain `HexDirection` enum. |
| `IMergeGamePlayController` | Input Port (Updated) | Application | Accepts `MergeSlideDirectionDTO` instead of domain `HexDirection`. |
| `HexaLines/Fit/Sort/Merge/RelicGameController` | Presentation Adapters (Updated) | Adapters | Wrap `UndoRedoUseCase` and `RecordProgressUseCase` with `IUseCaseAspectPipeline`, inject `IClockPort`, and pass `isCheckpoint: true` with actual `state.status` instead of `GameStatus.LOST`. |
| `CompositionRoot` | Composition Root (Updated) | Infrastructure | Passes `clock: this.clock` to gameplay controllers and deduplicates `../application/dtos` and `../application/ports` imports. |
| `eslint.config.js` | Guardrail (Updated, human-authorized) | Tooling | Adds `'react-native-*'` to `uiAndFrameworkPackages`. |

## Clean Architecture
- Inner layers remain 100% pure; `IMergeGamePlayController` no longer leaks `domain/topology/hex-direction`.
- `eslint.config.js` now blocks `react-native-*` packages (e.g. `react-native-svg`, `react-native-reanimated`, `react-native-gesture-handler`) in `domain`, `application`, and `adapters`.

## SOLID
- **SRP / OCP (AOP):** All 4 core use cases (`StartGame`, `ApplyMove`, `UndoRedo`, `RecordProgress`) run through `StandardUseCaseAspectPipeline` decorators without cross-cutting code inside use cases or controllers.
- **DIP:** Gameplay controllers depend on `IUseCase<...>` and `IClockPort` instead of concrete use case classes or `Date.now()`; `IMergeGamePlayController` depends on `MergeSlideDirectionDTO`.

## Design patterns
| Pattern | Participants | Problem solved | Simpler alternative rejected |
| --- | --- | --- | --- |
| Decorator (AOP) | `IUseCaseAspectPipeline` wrapping `UndoRedoUseCase` and `RecordProgressUseCase` | Uniform logging, timing, and error reporting for history and persistence operations. | Ad-hoc logging inside controllers violates SRP and duplicates cross-cutting logic. |

## Verification
- `npm run lint` — 0 errors (all 4 `import/no-duplicates` warnings in `CompositionRoot.ts` resolved; `'react-native-*'` restriction enforced across `domain`, `application`, and `adapters`).
- `npm run typecheck` — 0 errors.
- `npm run test:arch` — 3/3 suites, 61/61 tests passing (`lsp-contracts`, `layer-boundaries`, `solid-architecture`).
- `npx --no-install jest test/adapters/hexa-merge-controller.test.ts test/adapters/hexa-sort-controller.test.ts test/adapters/hexa-fit-controller.test.ts test/infrastructure/hexa-merge-play-screen.test.tsx` — 4/4 suites, 20/20 tests passing.

## AI usage
- Tool & model: Antigravity (Gemini 4 Neon).
- Prompt: Implement Priority 4.3 client AOP & DIP refactors (wrap `UndoRedoUseCase` & `RecordProgressUseCase` in `StandardUseCaseAspectPipeline`, remove `GameStatus.LOST` mid-game hack, inject `IClockPort`, replace `HexDirection` with DTO in `IMergeGamePlayController`, remove `CompositionRoot.ts` duplicate imports, extend `eslint.config.js` with `'react-native-*'`).
- Catches: `tsc --noEmit` caught `slidDirections: HexDirection[]` in `test/infrastructure/hexa-merge-play-screen.test.tsx`; updated to `MergeSlideDirectionDTO[]`.

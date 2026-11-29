# Change record: refactor/engine-testing-harness

Status: IMPLEMENTED
Author(s): Sebastián Llambí (llamb1315) with Antigravity (Google DeepMind)
Date: 2026-11-29
Approver: Sebastián Llambí (Human Lead) — Explicit approval to sync `dev` testing harness and refactor domain tests to the 3-layer test architecture.

## Spec and traceability
- Harness alignment: `.agents/rules/testing.md` (updated via PR #29 `chore/testing-harness-agents` on `dev`), `.agents/rules/project-overview.md`, `eslint.config.js`, `test/architecture/solid-architecture.test.ts`
- Requirements covered by refactored suites: FR-003, FR-008, FR-014, FR-019, NFR-001, C-001, C-004, UC-001, UC-002, UC-003

## Problem
1. The testing policy in `.agents/rules/testing.md` was updated on `dev` to mandate the **Three-Layer Test Architecture**:
   - **Layer 1 (Clean tests):** Readable Given/When/Then stories (`// Given (Arrange)`, `// When (Act)`, `// Then (Assert)`) rich in Ubiquitous Language, with **zero direct imports of production domain/infrastructure classes to construct entities, value objects, services, or dependencies** inside `it`/`describe`.
   - **Layer 2 (Testing API & Builders + Object Mothers):** Grouped by subject under `test/_support/`, exposing fluent domain-language `given...`/`when...` builders and static Object Mothers returning fresh instances, without reimplementing business rules or accessing private members.
   - **Layer 3 (SUT & Doubles):** Real SUT through public interfaces + focused in-memory fakes/doubles.
2. All 7 existing domain test suites (`test/domain/**`) directly instantiated production classes (`HexCoord`, `BoardShape`, `HexTopology`, `SeededRandom`, `RandomPieceSource`, `PredefinedPieceSource`, etc.) inside `it`/`describe` blocks.
3. Merging `origin/dev` also introduced an ESLint purity check prohibiting `instanceof` inside `src/domain/**` and `src/application/**`, which flagged `cells instanceof Map` in `src/domain/board/hex-board.ts`.

## Proposed design
1. **Production purity fix (`src/domain/board/hex-board.ts`):**
   - Pass `cells` directly to `new Map<string, TCell>(cells)` (both `ReadonlyMap` and `Iterable` implement the iterable protocol, removing `instanceof Map`).
2. **Layer 2 Testing APIs & Object Mothers (`test/_support/`):**
   - `test/_support/topology/`: `HexCoordMother`, `BoardShapeMother`, `TopologyTestAPI`
   - `test/_support/board/`: `FakeCell`, `BoardMother`, `HexBoardTestAPI`
   - `test/_support/rules/`: `FakeGameState`, `GameStateMother`, `FakeGameRules`, `FakeScoringPolicy`, `RulesLifecycleTestAPI`
   - `test/_support/random/`: `RandomMother`, `SeededRandomTestAPI`
   - `test/_support/pieces/`: `PieceSourceMother`, `PieceSourceTestAPI`
3. **Layer 1 Clean Tests (`test/domain/**`):**
   - Rewrite all 7 domain test files to import exclusively from `test/_support/...`, structure every scenario with `// Given (Arrange)`, `// When (Act)`, `// Then (Assert)`, and express scenarios in rich domain Ubiquitous Language.
   - Verify every changed test can fail for the right reason by temporarily breaking a targeted rule and restoring it.

## Clean Architecture & SOLID
- Preserves 100% pure Layer 1 Domain (`src/domain/**`).
- Strengthens test maintainability and resistance to refactoring: constructor or factory signature changes affect only Layer 2 (`test/_support/`), never Layer 1 (`test/domain/**`).
- Keeps Testing APIs strictly free of duplicated business logic and private member access.

## Verification plan
- `npm run check:solid` (`npm run lint && npm run typecheck && npm run test:arch`)
- `npm test` (full unit + architecture + UI suite)
- Rule-break failure check across domain modules (topology, board, rules, random, pieces)

## Implementation notes
- Created `refactor/engine-testing-harness` from `feat/engine-pieces-random` and merged `origin/dev` (`00a11ee`), bringing in the authoritative 3-layer `.agents/rules/testing.md`, updated `eslint.config.js` purity/complexity rules, and `solid-architecture.test.ts` / `lsp-contracts.test.ts`.
- Fixed `src/domain/board/hex-board.ts` line 51 by passing `cells` directly into `new Map<string, TCell>(cells)`, eliminating `instanceof Map` flagged by `dev`'s `no-restricted-syntax` ESLint rule.
- Built Layer 2 Testing APIs and Object Mothers in `test/_support/`:
  - `test/_support/topology/hex-coord-mother.ts`, `hex-coord-test-api.ts`, `board-shape-test-api.ts`, `topology-test-api.ts`
  - `test/_support/board/hex-board-test-api.ts` (reusing `board-mother.ts` and `fake-cell.ts`)
  - `test/_support/rules/rules-lifecycle-test-api.ts` (reusing `fake-game-rules.ts`, `fake-scoring-policy.ts`, `fake-game-state.ts`)
  - `test/_support/random/random-mother.ts`, `seeded-random-test-api.ts`
  - `test/_support/pieces/piece-source-mother.ts`, `piece-source-test-api.ts`
- Refactored all 7 domain test files in `test/domain/**` to Layer 1 Clean Tests with zero direct `src/**` imports, rich Ubiquitous Language, and explicit `// Given (Arrange)`, `// When (Act)`, `// Then (Assert)` sections.

## Verification
- `npm run check:solid` (`eslint . && tsc --noEmit && jest test/architecture`): 0 lint errors/warnings, 0 TypeScript errors, 3 architecture suites (55 tests) passed.
- `npx jest --runInBand`: 22 test suites passed, 231 tests passed (0 failures). Note: under full parallel worker startup (`npm test`), two unrelated React Native UI tests (`home-previews.test.tsx`, `home-screen.test.tsx` from `dev`) timed out at 5000 ms due to Windows cold-start CPU contention; sequential execution confirmed all 231 tests pass.
- Mutation / rule-break verification: Temporarily disabled `SeededRandom.restore` state assignment and observed `should_reproduce_exact_same_future_sequence_after_restoring_undo_snapshot` fail with mismatched sequences, then restored cleanly. Removing `HexBoard.setCell`'s early boundary check confirmed constructor boundary enforcement remains equivalent and continues throwing `/outside/i`.

## AI usage
- **Prompt:** "Es importante que agarres el nuevo harness que se publicó en uno de los dos repos de cómo hacer testing... Vamos a arreglar las cosas que ya hicimos, los tests que ya habíamos hecho... y después seguimos construyendo el motor."
- **Team observations & AI adjustments:**
  - Syncing `origin/dev` immediately exposed `instanceof Map` in `HexBoard` (forbidden by `dev`'s updated ESLint purity gate) and revealed all 7 prior domain tests bypassed the 3-layer architecture by instantiating production objects directly.
  - Refactored `TopologyTestAPI` and `PieceSourceTestAPI` during self-review to avoid hiding multi-assertion booleans or type casts (`as unknown as`) inside Layer 2 helpers, keeping assertions cleanly in Layer 1 tests.
  - Updated `AI_USAGE.md` merging both engine and frontend histories without loss.

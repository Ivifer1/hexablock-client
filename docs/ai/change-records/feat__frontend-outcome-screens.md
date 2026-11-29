# Change record: feat/frontend-outcome-screens

Status: PROPOSED
<!-- Only a human changes this line to "Status: APPROVED" (hooks block the agent from doing it). -->
Author(s): Leonardo Ibarra with Antigravity (Gemini 4 Neon)
Date: 2026-11-29

## Spec and traceability
- Use cases: Prepares post-match presentation for UC-001 (Start game), UC-002 (Apply move), UC-004 (Record progress); integrates with UC-005 (Home) and Screen 05 (Level Selection)
- Requirements: SUI-06, SUI-07, FIT-06, FIT-07, SRT-06, SRT-07, MRG-07, MRG-08, MRG-09, LIN-07, LIN-10, PRG-08
- Screen & text specs: `docs/specs/screens/06-victoria.md` (`VIC-01`–`VIC-11`), `docs/specs/screens/07-derrota.md` (`DER-01`–`DER-09`), `docs/specs/screens/10-textos.md`, and Stitch mockups (`06a`, `06b`, `07a`, `07b`)

## Problem
Clicking Play on direct modes (`Hexa Lines`, `Hexa Merge`) or picking a level on level-based modes (`Hexa Fit`, `Hexa Sort`) had no destination screen yet while the generic game engine and backend are under construction. The client needs Screen 06 (Victory) and Screen 07 (Defeat) aligned with the Stitch visual proposals, reachable through a temporary match preview screen with **Ver victoria** / **Ver derrota** buttons, built strictly with SOLID, Strategy-driven metrics policies, and design tokens (zero hardcoded colors or sizes).

## Proposed design
Extend `VictoryViewDTO` and `DefeatViewDTO` with backwards-compatible optional fields and open metric keys (`OutcomeStatDTO`), declare segregated application ports (`IVictoryController`, `IVictoryNavigationPort`, `IDefeatController`, `IDefeatNavigationPort`, `IOutcomeFixtureProvider`, `IOutcomeMetricsPolicy`, `IOutcomeMetricsPolicyRegistry`), implement presentation adapters (`VictoryPresenter`, `VictoryController`, `DefeatPresenter`, `DefeatController`, `DefaultOutcomeFixtureProvider`, `OutcomeMetricsPolicyRegistry`, and concrete `IOutcomeMetricsPolicy` strategies), build non-scrolling tokenized UI screens (`VictoryScreen`, `DefeatScreen`, `TemporaryMatchScreen` plus modular subcomponents and ES/EN translations), and wire them in `CompositionRoot` and `App.tsx`.

| Type | Kind | Layer | Responsibility (one sentence) |
| --- | --- | --- | --- |
| `VictoryViewDTO` / `DefeatViewDTO` / `OutcomeStatDTO` | DTO | Application | Carry localized outcome title, score, result summary, open-keyed secondary stats, tips, and available actions |
| `IVictoryController` / `IDefeatController` | Input Port | Application | Expose `executeAction` and `goBack` commands to outcome screens (2 members each, ISP) |
| `IVictoryNavigationPort` / `IDefeatNavigationPort` | Output Port | Application | Abstract post-outcome navigation targets (next level, replay, retry, new game, keep playing, levels, home) |
| `IOutcomeFixtureProvider` | Port | Application | Supply optional victory/defeat preview samples per mode while the game engine is pending |
| `IOutcomeMetricsPolicy` / `IOutcomeMetricsPolicyRegistry` | Strategy Port | Application | Compute mode-specific outcome metrics, remaining-goals text, tips, and grid-summary flags without variant conditionals |
| `VictoryPresenter` / `DefeatPresenter` | Presenter | Adapters | Enrich outcome DTOs via `IGameModeCatalog` and `IOutcomeMetricsPolicyRegistry`, filter invalid actions, and publish to output stores |
| `VictoryController` / `DefeatController` | Controller | Adapters | Validate allowed actions and dispatch navigation commands + hardware back behavior |
| `OutcomeMetricsPolicies` / `OutcomeMetricsPolicyRegistry` | Strategy & Registry | Adapters | Implement `DefaultOutcomeMetricsPolicy`, `LevelStarsMetricsPolicy`, `ScoreGapMetricsPolicy`, and `ObjectivesProgressMetricsPolicy` |
| `VictoryScreen` / `DefeatScreen` / `TemporaryMatchScreen` + `src/infrastructure/{victory,defeat}/*` | React Native UI | Infrastructure | Render non-scrolling, single-viewport Stitch-aligned outcome screens and temporary preview screen using 100% design tokens |
| `outcomeTranslations.ts` / `outcomeFixtures.ts` / `OutcomeIcons.tsx` | Infrastructure | Infrastructure | Provide ES/EN text catalog entries, spec/Stitch sample fixtures, and tokenized SVG icons |

## Clean Architecture
- Dependency directions: `infrastructure -> adapters -> application -> domain` (inwards only).
- Screens depend only on `src/application/` ports/DTOs and `src/infrastructure/` UI/theme primitives; only `CompositionRoot.ts` imports concrete adapters.
- Zero concrete variant string conditionals (`lines`, `fit`, `sort`, `merge`) exist in `application/`, `adapters/`, or screens; verified by `test/architecture/solid-architecture.test.ts` and `test/architecture/layer-boundaries.test.ts`.

## SOLID
- **SRP:** Presenters only map/enrich DTOs; Controllers only validate/dispatch actions; each `IOutcomeMetricsPolicy` computes one category of metrics; UI components are split into focused hero cards, result renderers, shared stat grids, and action stacks.
- **OCP:** Adding 8+ new game modes with distinct goals/metrics only adds new `IOutcomeMetricsPolicy` classes and registrations in `CompositionRoot`, plus optional custom formatters/icons/result renderers—zero edits to presenters, controllers, DTOs, or screens.
- **LSP:** All `IOutcomeMetricsPolicy` implementations and output stores satisfy their contracts with safe defaults (`DefaultOutcomeMetricsPolicy`).
- **ISP:** Every new application port has 1–6 members (`IVictoryController`: 2, `IDefeatController`: 2, `IOutcomeMetricsPolicy`: 2, `IOutcomeMetricsPolicyRegistry`: 1, `IOutcomeFixtureProvider`: 2, `IDefeatNavigationPort`: 3, `IVictoryNavigationPort`: 6).
- **DIP:** Presenters, controllers, and screens depend strictly on application interfaces injected via `CompositionRoot`.

## Design patterns
| Pattern | Participants (role → class) | Problem it solves here | Simpler alternative rejected and why |
| --- | --- | --- | --- |
| Strategy | Strategy → `IOutcomeMetricsPolicy`; Concrete Strategies → `LevelStarsMetricsPolicy`, `ScoreGapMetricsPolicy`, `ObjectivesProgressMetricsPolicy`, `DefaultOutcomeMetricsPolicy`; Context → `VictoryPresenter`, `DefeatPresenter` | Decouples mode-specific metric calculations and feedback tips from presenters and UI | Deriving stats inside `VictoryHeroCard` or branching on `gameId` in presenters; rejected because it violates OCP and SRP when scaling to many modes |
| Registry | `OutcomeMetricsPolicyRegistry`, `DEFAULT_VICTORY_RESULT_RENDERERS`, `DEFAULT_STAT_FORMATTERS`, `DEFAULT_STAT_ICON_RENDERERS` | Maps open string keys / summary kinds to strategies without closed `if/switch` chains | Hardcoded `switch` statements in components; rejected because each new metric format or variant would require modifying existing UI files |
| MVP | View → `VictoryScreen`, `DefeatScreen`; Presenter → `VictoryPresenter`, `DefeatPresenter`; Controller → `VictoryController`, `DefeatController` | Keeps React Native screens declarative and testable with plain DTOs | Handling navigation and action filtering directly inside JSX; rejected by Clean Architecture rules |

## Extensibility and infrastructure independence
- Adding a new mode (e.g. `hexa-rush` or 8 new variants) only requires registering its `GameModeDescriptor`, an `IOutcomeMetricsPolicy` in `CompositionRootOptions.outcomeMetricsPolicies`, and its i18n keys.
- Replacing `TemporaryMatchScreen` with Screen 09 (Gameplay frame) only updates navigation wiring in `App.tsx` and connects game-end use cases to `victoryPresenter.present(...)` / `defeatPresenter.present(...)`.
- Files that would NOT change: `VictoryScreen.tsx`, `DefeatScreen.tsx`, `VictoryHeroCard.tsx`, `DefeatHeroCard.tsx`, `OutcomeShared.tsx`, `VictoryPresenter.ts`, `DefeatPresenter.ts`, `VictoryController.ts`, `DefeatController.ts`, and `src/domain/**`.

## Open questions for the team
- `P-05` (Fit star calculation), `P-10` (Sort scoring composition), `P-12` (Keep playing in Merge), `P-23` (Last level behavior when server adds levels).
- Decide whether `DefeatScreen` for Sort should keep or remove the `Niveles` footer link (currently kept per `07b`, while Victory for level modes omits `Niveles` as requested).

## Implementation notes
- `MenuScreenShell` skips `headerInner`'s `minHeight` when `header` is null and supports centered non-scrolling `fixedBody` (`scrollable={false}`, `centerBody`), allowing Victory and Defeat to fit in a single mobile viewport without scrolling.
- Removed background fill from secondary stat tiles (`OutcomeStatGrid`) per live visual review.
- Level-based Victory fixtures (`fit`, `sort`) expose `NEXT_LEVEL` as primary CTA, `REPLAY_LEVEL` as secondary CTA, and `GO_HOME` in the footer (without `GO_TO_LEVELS`).

## Verification
- `npm run typecheck` — clean (`tsc --noEmit`).
- `npm run lint` — 0 errors, 0 warnings.
- `npm test` — 23/23 suites, 228/228 tests passed (including `solid-architecture.test.ts`, `layer-boundaries.test.ts`, `lsp-contracts.test.ts`).
- Automated grep audit confirmed zero hardcoded hex colors and zero hardcoded numeric style sizes across all new outcome UI files.

## AI usage
- Tool & model: Antigravity (Google) with Gemini 4 Neon.
- Prompts: Implement screens `06-victoria.md` and `07-derrota.md` with a temporary match preview screen (`Ver victoria` / `Ver derrota`), align visually with Stitch mockups (`06a`, `06b`, `07a`, `07b`), adjust level-complete actions (primary Next Level, secondary Replay, remove Levels), make both screens fit in a single viewport without scrolling, remove background fill from Moves/Time containers, refactor metrics into a Strategy policy for extensibility, and migrate changes to a dedicated feature branch.
- Team modifications & AI anomalies caught: (1) Team caught that the agent skipped reviewing StitchMCP proposals on the first pass — corrected by inspecting all 4 Stitch mockups (`06a`, `06b`, `07a`, `07b`) and consulting the team on extra elements before editing; (2) Automated SOLID gate caught concrete literal `'LINES'` in a DTO union (`OutcomeStatIconKind`) — replaced with open `string` keys and generic `'GRID'`/`'CLUSTER'` names; (3) Team caught that Victory/Defeat overflowed into scrolling and had background boxes on Moves/Time — fixed with non-scrolling `MenuScreenShell` + compact tokens; (4) Team identified that deriving metrics in UI/DTOs would not scale to 8+ modes — refactored into `IOutcomeMetricsPolicy` Strategy + `OutcomeMetricsPolicyRegistry` and open icon/formatter registries.

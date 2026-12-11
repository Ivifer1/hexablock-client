# Change record: test/client-business-rules

Status: PROPOSED
Date: 2026-12-10

## Spec and traceability

- Existing engine session behaviours: UC-001, UC-002 and UC-003.
- Scope approved in conversation: adapt the common engine tests first; no production edits.
- This record does not mark any production design as human-approved.

## Problem and approach

The engine suite already has reusable support, but its clean tests still contain expectations,
pass scenario data during When and mix preparation/actions. Preserve the existing behaviours
while giving each example a complete Given, parameterless When and semantic Then.

`GameEngineMother` reuses the established fresh shared examples. `GameEngineTestAPI` assembles
the real engine with existing fake cells/rules/scoring and deterministic randomness. It compares
public observable values, never object identity, private fields or implementation call counts.
The exclusive old engine API is replaced; shared helpers and all other suites remain unchanged.

## Architecture, patterns and trade-offs

Only test support changes: Object Mother supplies data; Testing API owns assembly, actions and
assertions. Production dependency directions, ports, composition and game rules do not change.
SRP separates scenario data from exercise/assertion support. Existing shared examples are reused
instead of copying them or forcing a repository-wide support migration.

## Verification

- Baseline: 87 Jest suites / 614 tests plus 19 startup tests passed; types and lint passed.
- Baseline lint has five existing warnings; dependency audit reported 34 findings during install,
  not triaged or remediated by this test-only change.
- A behavioural RED before production implementation is not applicable: production behaviour is
  unchanged. Isolated broken-rule probes validate regression sensitivity after the refactor.
- Final engine suite: 20/20 passed. Full suite: 87 Jest suites / 620 tests plus 19 startup tests passed.
- Final types and lint passed with the same five existing warnings.
- Ten isolated broken-rule probes were detected by real assertion failures: restart history,
  invalid moves, random rollback, undo/redo randomness, redo state, terminal guard, redo branch,
  single-move limit and combo scoring. No parse/import failures counted as detections.
- An equivalent terminal-status guard was accepted by all 20 scenarios.
- All mutations were confined to a physical temporary project copy; production is unchanged.

## Rollback boundary and risk

Restore the old engine suite/API and remove the new engine support and catalogue to undo this
unit. No stored data, application dependencies, runner, CI, UI, variants or diagram changes.
Risk: none. The replaced API has one suite consumer; shared support is not modified.

## Lines unit

- Authorization: adapt Lines only after the engine; keep the approved fluent `api` layout.
- Preserve all 8 prior scenarios, including initial session, invalid/reused slot, scoring,
  combo, tray replenishment, loss with gaps, triangular geometry and catalog validation.
- Separate preparation and actions into 15 gameplay examples and 2 catalog/Builder checks.
- Move only the exclusive Lines Mother/API to `test/support/variants/hexa-lines/`; preserve
  shared helpers and all other variant/UI/adapter suites. The catalog checks are now under
  `test/technical/variants/`, still discovered by the existing Jest configuration.
- Explicitly exercise the three axes and occupied/overhanging placements from the reviewed
  cases. Rejected moves compare public game/tray values, not private fields or call counts.
- No production behaviour changes: meaningful production RED before an implementation is
  not applicable. Baseline engine+Lines28 passed; focused Lines17 and types passed.
- Final focused checks passed: 15 gameplay plus 2 technical examples. Full suite passed:
  88 Jest suites / 629 tests plus 19 startup tests. Types and lint passed, retaining five
  pre-existing file-length warnings; focused lint is clean.
- Eleven isolated broken behaviours were detected through assertion failures: line detection,
  omitted axis, combo multiplier, replenishment, loss with gaps, occupied placement, reused
  slot, disabled undo, endless goal/stars and duplicate piece-cell rejection.
- Duplicate-rejection sensitivity initially produced a matcher-type failure because no error
  existed. The Testing API now asserts error presence before matching its message; the
  bounded recheck detects the missing rejection through a real expected/received assertion.
- The equivalent detector condition (some instead of negated every) passed all 17 examples.
  All mutations were in a physical temporary project copy; no live production edits.
- Parent final focused/full checks and types/focused lint passed after that correction.
- Rollback boundary: restore only the former Lines suite/support, remove the new exclusive
  support and technical suite, and remove this unit's documentation entries.
- Risk: none. Only exclusive test helpers are replaced; no runner/CI/dependencies or shared
  application contracts change.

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

## Fit unit (2026-12-11)

- Authorization: adapt Fit only, preserving the `api` layout and all eight existing scenarios.
- Separate the exclusive combined helper into a fresh-data Mother, gameplay API and technical
  catalog/source API under `test/support/variants/hexa-fit/`. Shared helpers are unchanged.
- The clean gameplay suite has 33 examples: invalid placement, rotation/placement/removal,
  incomplete/complete figures, star limits, history, and all 15 official solutions.
- Three technical checks separately preserve fixed source order/exhaustion and all existing
  catalog invariants/progressive-size checks. Existing Jest discovery needs no changes.
- Additional star examples isolate inclusive move/time limits already defined by the fixture;
  the original 18/45/150-second examples remain. Full rotations arrange counted extra moves.
- Each supplied solution's prior moves are accepted through the public engine during Given;
  When places its final piece. No solver or expected score calculation is duplicated.
- Baseline Fit8 passed; focused36 and types passed. Production-preserving refactor, so no
  behavioural RED before production implementation applies. Sensitivity checks run isolated.
- Final focused coverage: 33 gameplay and 3 technical examples. Full checks passed:
  89 Jest suites / 657 tests plus 19 startup tests, typecheck and lint. Five pre-existing
  file-length warnings remain; no production/configuration/dependency diff exists.
- Fifteen isolated broken behaviours were caught by real assertions: invalid result reporting,
  occupancy, rotation/counting/orientation, removal/return, early/missing completion,
  inclusive move/time boundaries, their conjunction, undo depth, redo state and fixed order.
- All 15 official solution cases failed when completion was disabled, demonstrating that
  they exercise the real winning condition rather than manufacturing a successful result.
- Equivalent star logic with its conjunction operands swapped passed all 36 examples.
  Threshold ordering was preserved. All mutations stayed in a physical temporary copy.
- Parent final spotcheck is recorded in the private feature logbook.
- Rollback boundary: restore the previous Fit suite/combined helper, remove the new exclusive
  helpers and technical suite, and remove this unit's documentation entries.
- Risk: none. Only exclusive test support changes; no production, shared helpers, stored data,
  framework, dependency, runner, CI, public application contract or diagram changes.


## Sort test-only adaptation (2026-12-11)

- Authorization: adapt Sort tests, not production; preserve the requested `api` fluent layout.
- Baseline: the original 18 tests passed, including three now-superseded expectations.
- Replace mixed inline setup with exclusive Mother/gameplay/stack/progress/catalog APIs.
- Preserve valid placement/rejection, transfer/tie/cascade, goal/loss, scoring/progress,
  value-object immutability, seeded generation and level-shape/preset coverage.
- Focused22: 19 passed and three failed by assertions, not runtime errors:
  whole-pile clear leaves amber, real level5 does not clear at10, and real Sort permits undo.
- Real factory undo configuration and later-level threshold are deliberately retained in
  the SUT wiring; the support does not mask either mismatch with a custom override.
- Given arranges data and prior actions; When has no parameters; Then owns assertions.
  The scoring oracle is literal170, not a duplicate calculation of the scoring algorithm.
- No meaningful implementation GREEN is claimed. Source fixes require separate scope;
  runtime app demonstration is N/A for this test-only unit.
- Rollback: restore the prior Sort suite, remove its new exclusive support and two additional
  suites, and remove this unit's documentation entries; no other variant is affected.
- Risk: none. Exclusive tests/support only; no production, shared helper, public application
  contract, stored format, dependency, runner, CI, security, concurrency or diagram changes.
- Full verification: 91 Jest suites (90 passed, one failed), 661 tests (658 passed,
  the same three specification failures), plus 19 startup tests passed. Typecheck and lint
  exit0; five pre-existing file-length warnings remain. Parent focused spotcheck22 matches.
- Seven isolated regressions produced new assertion failures beyond the known baseline:
  valid placement, transfers, tie preference, victory, full-board defeat, transfer scoring
  and lower-tile preservation during transfer. Zero runtime-error suites were counted.
- Equivalent scoring addition order retained exactly the same three known failures;
  this is baseline equivalence, not an all-green result. Temporary source bytes restored.
- Local state remains uncommitted and partial because production does not meet these rules;
  no publication or successful CI is claimed. Other variants/application remain deferred.
- Native assessment after explicitly selecting all seven new test/support files:
  medium / under_budget, review_due=false; no review started or approval invented.

### Confirmed team-rule correction (2026-12-11)

- The user explicitly superseded the three earlier Sort expectations: preserve lower colors,
  use progressive thresholds, and allow the latest move to be undone. The RED report above
  is historical evidence, not an outstanding production-fix requirement.
- Reproduced the previous 19 passed / 3 failed baseline before updating expectations.
- Updated those three stories without mocks or overrides of the factory/level policy.
  Added separate twelve-tile boundary and second-undo rejection stories to preserve the
  original single-move history behavior. Now 18 gameplay + 3 stack + 3 technical examples.
- Then checks exact residual tiles, clear/goal telemetry and events, no-clear behavior below
  the threshold, and full state/random/history restoration on undo. Existing production,
  shared support, dependencies, CI, UI and diagrams remain unchanged. Risk: none.
- Final focused: 24/24. Full runner: 91/91 suites, 663/663 Jest + 19/19 startup;
  typecheck/lint exit0, with the same five pre-existing file-length warnings.
- New physical scratch probes all fail through assertions, with no runtime-error suites:
  removing lower colors (1 failure), forcing threshold10 (1), unlimited undo (2).
  Equivalent threshold comparison passes24/24; the isolated baseline also passes24/24.
  Earlier seven sensitivity checks remain historical evidence of the unchanged scenarios.
- Parent ran focused24/24 and diff --check on the final normalized candidate. Runtime
  harness N/A: tests-only change with no application behavior change. No publication.
- Rollback boundary remains this Sort-only test/support/documentation unit; no app runtime
  demonstration is applicable because production behavior is unchanged.

## Merge unit (2026-12-11)

- Authorization: continue pending variants and use the available session model for the
  previously blocked read-only map. Approved S5 distinguishes objective and endless play.
- Original 22 mixed examples passed before edits. Preserve their observable checks in
  37 gameplay/session/line/tile examples and 10 technical examples. Exclusive support now
  separates fresh Mothers from focused APIs; clean tests have complete Given, parameterless
  When and semantic Then, with the requested fluent layout.
- Keep six literal edge coordinates, invalid-slide immutability, exact twelve-point scoring,
  milestone/progress, objective victory, defeat, chains one through four and unrelated reset.
  Preserve standard-session reproducibility, single-step undo, random restoration and identical
  replay spawn; line movement records, no double merge, six invalid tile values, direct
  incompatible rejection, geometry partitions/order, source and fake-token genericity.
- No production implementation: pre-implementation behavioural RED is not applicable to
  this test-only refactor. Physical isolated mutations establish sensitivity instead.
- Focused 47/47; full 91 suites / 688 Jest plus 19 startup passed. Typecheck and lint exit0;
  only five pre-existing file-length warnings. No runner/config/dependency changes.
- Sixteen isolated broken-rule probes caused genuine assertion failures, not runtime errors:
  scoring, spawn, endless status, objective status, defeat, chain increment, undo limit, RNG
  restoration, tile doubling/validation/compatibility, line reuse, movement marks, geometry
  partition, missing fours and numeric-only resolver. Equivalent sum order passed47/47.
- Limits: the source mutation proves appearance of four, not the 90/10 distribution or a
  standalone nondeterminism mutation. Invalid-slide and unrelated-chain checks remain exact
  but have no dedicated mutation probe in this block. No stronger sensitivity claim is made.
- Rollback: restore the five original Merge suites and their exclusive helper; remove the
  new Merge support/technical suite and this unit's documentation. Other subjects unchanged.
- Runtime harness: N/A; this unit exercises only in-memory domain behavior.
- Risk: none. Exclusive test support only; public production contracts and shared helpers unchanged.

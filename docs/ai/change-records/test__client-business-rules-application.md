# Change record: application test stories

Status: PROPOSED
Date: 2026-12-11
Branch: test/client-business-rules

## Authorized scope and traceability

Adapt existing client application tests using Object Mother -> focused Testing API ->
clean Given/When/Then stories. Related behaviours: UC-001 start, UC-002 play, UC-003
history, UC-004 record progress, generic level loading and existing transversal aspects.
Keep every still-valid teammate scenario and retain technical coverage separately.
No production design is self-approved by this record.

## Preserved coverage and classification

The 34 prior examples become 42 separate examples, not 42 new product requirements:

| Prior subject | Before | Current location and examples |
| --- | --- | --- |
| Generic game use cases | 7 | `test/application/game-use-cases.test.ts`: 8; undo and redo are independent actions. |
| Record progress and mixed validation | 6 | `test/application/record-progress-use-case.test.ts`: 5; `test/domain/progress-validation.test.ts`: 5 validators. |
| Load variant levels with real local sources | 2 | `test/application/load-variant-levels.use-case.test.ts`: 2 in-memory-port examples; `test/technical/adapters/local-level-sources.test.ts`: 2 real local-catalog examples. |
| Individual aspects and stacked decorators | 9 | `test/technical/application/aop-aspects.test.ts`: 10; rejected and thrown moves do not share one test. |
| Game mode registry adapter | 7 | `test/technical/adapters/game-mode-registry.test.ts`: 7; public descriptor values, duplicate errors and registration order. |
| Standard pipeline and composition | 3 | `test/technical/application/standard-use-case-aspect-pipeline.test.ts`: 2; `test/technical/composition/standard-game-pipeline.test.ts`: 1. |

The validator examples invoke functions for the actual progress data types; they are not
presented as value-object constructors. The registry adapter no longer asserts object
identity: its public descriptor data, order, extension and entry kinds remain checked.
Composition still starts only the four original classic variants; it retains its existing
zero-delay task boundary and is not mislabeled as an isolated gameplay unit.

## Test architecture and trade-offs

- Fresh Mothers prepare game states/moves, terminal results, source examples and descriptors.
- APIs assemble real application use cases with the existing engine, fake cells and seeded
  rules. Given prepares all action input; each public When is parameterless. Semantic Then
  methods own assertions, including response data, persisted values, failures and history.
- `GameUseCasesMother` reuses the shared `GameStateMother`; that helper is not edited or moved.
- `RecordProgressTestAPI` reuses the existing `InMemoryProgressRepository`; its implementation
  and adapter consumers remain untouched. No duplicate progress persistence algorithm is added.
- Existing AOP logger/reporter/clock/session-store doubles are reused unchanged. The standard
  pipeline retains the real structured logger and its logger-backed reporter in its success
  example; the failure example keeps its in-memory reporting boundary.
- Game snapshot comparisons project only public scalar state and board cell values, not
  private board representation or object identity.
- Exclusive game, progress and AOP APIs migrate under `test/support/application/`. The old
  APIs have no remaining consumers. Technical source/registry/composition APIs live beside
  their named subjects under `test/support/adapters/` and `test/support/technical/`.
- The extra files separate gameplay, domain validation, adapter contracts and composition.
  They add test-maintenance surface but prevent one helper from owning unrelated concerns.

SRP applies to data versus assembly/action/assertion support. Object Mother and Testing API
are test patterns only; no new runtime pattern, abstraction, dependency or variant registry
is introduced. The real generic use cases still depend on ports; production dependency
arrows are unchanged. Future variants add their own examples without changing these generic
use-case tests or the shared engine.

## Verification

A meaningful implementation RED is not applicable: this is a production-preserving test
refactor with an observed green baseline of 34 application examples (the parent's combined
Relic/application run passed 39). Broken-rule sensitivity is tested in a physical scratch
copy, never by editing live source or weakening an assertion.

- Focused final application/domain/technical selection: 9 suites, 42 tests passed.
- Targeted ESLint normalization/check: exit 0, no reported warnings.
- Complete project tests, typecheck and lint are coordinated by the parent after both
  disjoint writer units finish; this record does not claim those checks prematurely.
- Final isolated selection: 42/42 passed before probes and with an equivalent reversal of
  the active-game comparison operands in `RecordProgressUseCase`.
- Fourteen independent broken-rule candidates caused 28 genuine assertion failures, with
  zero import/syntax/runtime-error suites: terminal-start admission, returned move success,
  history availability, score maxima, persistence failure reporting, defeated-level completion,
  fallback origin, negative-score validation, completion logging, negative-clock clamping,
  boundary reporting, autosave, duplicate registration and mode listing order.
- The initial physical scratch setup lacked audio assets for the composition import. After
  copying the existing assets, baseline and all probes ran successfully. That setup failure
  is not counted as mutation sensitivity.
- Only the negative-score validator was individually mutated; no claim is made that every
  validation boundary, star-maximum rule, active-game guard, primary-source data path, recovery
  callback or logger-adapter detail received its own mutant. Their existing assertions remain.
- `tsc --noEmit`: exit 0 after final code normalization. Full-suite/lint evidence remains
  parent-owned and must be collected after both writer units finish.

## Boundaries and rollback

Restore the six prior application suites and their three exclusive APIs, and remove the
new subject support and relocated suites, to undo this unit. Shared fakes, production,
configuration, runner, dependencies, diagrams, private material and remote state are unchanged.

Risk: none. This unit changes only exclusive test support, test descriptions and passive
coverage documentation; no runtime contracts or shared helper behaviour is changed.

## Parent combined readback

- Final combined runner: 96 suites / 716 Jest plus 19 startup tests pass; typecheck and lint
  exit 0 with the same five pre-existing file-length warnings.
- Parent reran the combined focused selection: 12 suites / 67 Relic/application examples pass.
- Source, manifests/lock, shared state Mother, progress repository and AOP doubles are unchanged.
- After explicitly staging the intended new files, native assessment is medium / under_budget,
  review_due=false. The earlier untracked-inventory assessment was unassessable, not approval;
  its missing inventory is now resolved. No START, consent, approval or receipt was fabricated.

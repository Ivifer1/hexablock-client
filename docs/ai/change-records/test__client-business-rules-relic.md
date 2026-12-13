# Change record: client Relic business-test stories

Status: PROPOSED
Date: 2026-12-11
Branch: test/client-business-rules

## Authorized scope

Continue the approved test-only adaptation, preserving all five original mixed Relic examples.
No production design is proposed or marked human-approved. Production, shared helpers, runners,
dependencies, CI and diagrams remain unchanged. No publication is authorized by this record.

## Structure and coverage

- `RelicMother` supplies fresh placements, power-up requests and an explicit three-cyan-ten
  triangle. `RelicTestAPI` wires the real factory or engine/rules with deterministic randomness,
  applies public moves and owns all assertions. No disk, database or network is used by the subject.
- Fifteen independent gameplay examples preserve initial empty/eight-tile state, empty-play
  rejection, both valid placements, fallback detection, exact unplayed tile IDs/order, seeded
  triangle detection/scoring, and the real two-paint/double-hand flow into the shop.
- A separate exact fixture protects Geometer's +35 base contribution: level-one triangle with
  three unmodified cyan tens scores `(28 + 30 + 35) * 3 = 279`. This is not an expectation for
  arbitrary seeded hands. Inclusive round boundaries use prior score 271/270 and two hands:
  550 opens the shop and grants four coins; 549 remains active without a reward.
- Shop examples preserve pack opening, choosing an upgrade and selling Geometer. Assertions
  cover five-coin pack cost, three choices, selected pattern level 1 -> 2 without a second charge,
  pack closure, continued shop phase, three-coin sale refund and the freed equipment slot.
  No swap was exercised by the former test despite its title, so none is invented here.
- Two generic inventory stories retain original charges, immutable hammer consumption and
  adding three bombs to reach five. These live separately from variant gameplay.
- Eight technical configuration stories protect exact initial/next-level/boss targets
  550/1400/1210/1390/6360, four named glacial cells, one-hand and hidden-color bosses, and
  19/21/23-cell shapes. They remain discoverable under the existing Jest runner.

Only exclusive test support changes. Object Mother and focused Testing APIs separate fresh
arrangement data from actions/assertions (SRP); existing domain Strategy/Factory composition is
reused without adding production patterns. Another variant does not need these support files.

## Verification

The baseline is production-preserving GREEN, not a production behavior implementation requiring
an artificial preimplementation RED. The former five mixed tests become 25 single-action examples:
15 gameplay, two inventory and eight technical configuration checks.

- Focused Jest: three suites / 25 examples pass.
- Focused ESLint: zero errors or warnings.
- A concurrent whole-project typecheck initially saw missing old application helper imports
  while the disjoint application unit was being migrated. Parent owns final combined typecheck.
- Fourteen isolated broken-rule probes each fail through real `expect` assertions, with zero
  runtime/import failure suites: initial target, Geometer base, tile consumption, wild paint,
  round reward, inclusive threshold, pattern upgrade, sale refund, pack cost, inventory consume,
  inventory add, initial hand size, glacial cells and board shape.
- Equivalent inclusive threshold rewrite accepts all 25 focused examples. Scratch production
  bytes are restored exactly; live source was never mutated.

## Known semantic distinction

The round score and generic engine score are not assumed interchangeable. Relic emits
`HAND_PLAYED` only while the resulting phase is `PLAYING`; completing the round changes phase
to `SHOP`. These tests assert the approved round target/reward behavior without altering or
claiming equivalence of the generic score at that transition.

Risk: none. Exclusive test helpers and existing discovery only; no public production contract,
stored data, concurrency, delivery or shared helper changes.

## Parent combined readback

- Final combined runner after both disjoint units normalized: 96 suites / 716 Jest and
  19 startup tests pass; typecheck and lint exit 0 with five pre-existing warnings.
- The transient missing application imports described above are resolved. No source,
  shared-support, manifest, lock, runner, UI or diagram changes were introduced.
- Parent focused spot check: combined Relic/application selection 12 suites / 67 examples passed.
- Native current-change assessment after staging the intended inventory: medium / under_budget,
  review_due=false. No review consent, approval or receipt is claimed.

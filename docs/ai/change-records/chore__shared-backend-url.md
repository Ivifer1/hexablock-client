# Change record: chore/shared-backend-url

Status: APPROVED
Author(s): Ivifer Pita
Date: 2026-12-05

## Spec and traceability
- Authorized request: prepare a local client branch pointing to the deployed backend, without publication.
- Existing remote authentication, level and progress adapters are preserved.
- This is infrastructure configuration, not a new game or business rule.

## Problem
The shared client currently requires a private environment file to select an API.
Its development launcher may start local MongoDB and Nest even when a remote API is configured.
Changing only the environment example would not configure teammates automatically.

## Proposed design
- Use https://hexablock-backend.onrender.com as the shared public default API origin.
- Keep one shared configuration value usable by Node startup tooling and the composition root.
- Preserve explicit API overrides and allow an explicitly empty value to disable HTTP.
- For a remote API, start only Expo: do not probe local backend ports, start Mongo/Nest or run seeds.
- Preserve explicit local-backend startup, platform arguments and SKIP_BACKEND semantics.
- Update the environment example, README and AI usage record without secrets.

| Type | Kind | Layer | Responsibility |
| --- | --- | --- | --- |
| Shared API configuration | Public configuration | Infrastructure | Supplies the default API origin |
| CompositionRoot | Existing composition root | Infrastructure | Applies explicit override precedence |
| start-with-backend | Existing development launcher | Tooling | Starts only the services required by the selected API |

## Clean Architecture
No changes to domain, application, repository ports or HTTP adapter contracts.
Atlas credentials remain on Render and are never included in the client.
No class-diagram changes; deployment documentation may name Render as the API host.

## SOLID
- SRP: application composition selects its API; startup tooling selects local processes.
- DIP: existing HTTP gateways and inner ports remain unchanged.

## Design patterns
No new pattern or abstraction beyond shared configuration is required.

## Extensibility and infrastructure independence
The API origin remains replaceable without changing variants, domain or application code.

## Alternatives considered
Changing only .env.example is insufficient because teammates would still need local setup.
Changing only CompositionRoot leaves the launcher starting unnecessary local services.

## Test plan
- Observe a failing default-URL test before implementation.
- Use injected network/process doubles; never call Render or Atlas from tests.
- Cover the shared default, custom remote URL, explicit local URL, empty offline value and override precedence.
- Preserve SKIP_BACKEND and start/android/ios/web argument forwarding.
- Run focused tests, full Jest suite, typecheck and lint; report unavailable checks honestly.
- Risk: item 5 (startup/environment) and item 3 (shared configuration interpretation); independent verification required.

## Open questions for the team
Ivifer Pita approved this design in chat on 2026-12-05: si. Publication and merge remain unauthorized.
Publication and merge are not authorized.

## Implementation notes
Implemented on isolated branch chore/shared-backend-url, based on dev b67551e.
A JSON public configuration is shared by CompositionRoot and the Node launcher.
Explicit local, remote and empty/offline overrides remain supported. The test
setup stays offline; connection scenarios inject fake fetch implementations.
Startup tests evaluate the real launcher in an isolated VM with fake filesystem,
network and process boundaries. npm test runs those checks before Jest.
No dependency or lockfile changes; npm ci --ignore-scripts installed existing
locked dependencies only in the isolated worktree. No services were started.
No commit, push, pull request, merge or deployment was performed.

## Verification
- RED startup: 11 failed, 3 passed before implementation; default, remote and offline rules failed as expected.
- RED composition: 1 failed, 4 passed before changing the shared default.
- Focused composition: 2 suites / 13 tests passed after implementation.
- Full npm test: 68 Jest suites / 506 tests passed plus 14 isolated startup tests.
- Independent verifier found IPv6 loopback regression; added a failing regression, normalized brackets, then 15 startup tests passed.
- Independent bounded IPv6 recheck: PASS, no confirmed blockers remain.
- npm run typecheck: PASS.
- npm run lint: PASS with three unchanged warnings (two controller max-lines warnings and one settings test unused variable).
- git diff --check: PASS.
- Base/current differential: explicit local API with start/android/ios/web produced identical simulated stdout, stderr, exit and process effects; temporary baseline removed.
- Node VM-module tests emit the expected experimental API warning on Node 24.
- User granted native review for lineage review-748da55203b5897c; no native approval claimed yet.
- Native R1-001/R2-001/R3-001/R4-001 correction: normalize localhost trailing dots and resolve frontend dotenv configuration through the existing Expo CLI environment loader. Preserve inline comments and .env.local overrides, including SKIP_BACKEND and hosts without LAN IPv4.
- Reproduced four native findings as RED; all 19 isolated startup tests pass after the bounded correction. No dependencies or lockfile changed.
- Expo Go, live writes, level loading and web CORS were not exercised or changed.

## AI usage
Codex implemented the human-approved design and tests. An independent verifier identified and rechecked the IPv6 correction.

## Final native review outcome

Review review-748da55203b5897c approved the bounded correction and was acknowledged
with authority burned for target sha256:41a50369992d7ca91913eaf14aa2bb1286d7dc46e3777c280d36c9f4d080fea4.
Reviewed corrected tree: 0da15e685cad5bbda8c55378c2dcfdf406303f08.
Final full checks: 19 isolated startup tests and 68 Jest suites / 506 tests passed;
typecheck and lint passed (three pre-existing lint warnings).
R2-002 remains informational: resolve API configuration once during startup to
avoid a concurrent environment-file edit changing the selected origin. It does
not reopen review and was not changed beyond the authorized correction.
This final outcome note is passive documentation added after acknowledgement;
reviewed executable source, configuration and tests are unchanged.
No commit or publication authorized or performed. Expo Go runtime still untested.

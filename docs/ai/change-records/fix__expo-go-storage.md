# Change record: fix/expo-go-storage

Status: IMPLEMENTED; local functional verification complete
Date: 2026-12-09

## Scope and authorization
The maintainer accepted a separate local branch to correct Expo Go storage compatibility before
testing saved progress. This is a dependency correction for the existing persistence ports,
not a new product rule. Publication, merging, real-account writes and diagram changes are not
part of this authorization. Formal specification approval states remain unchanged.

## Root cause and change
The client declared AsyncStorage ^3.1.1, while installed Expo 58.0.22 recommends 2.2.0.
The version 3 default export still requires the newer RNAsyncStorage native bridge, including
legacy_multi* methods. Expo Go supplies the older native contract. The application adapter
catches storage errors, so a loaded screen alone cannot demonstrate successful persistence.
Pin only @react-native-async-storage/async-storage to 2.2.0 and update its related lock entries.
Remove its unused idb dependency and add the version-2 merge-options/is-plain-obj dependencies.
All other direct declarations, application source, tests, CI, storage keys and serialized
payloads are preserved. No data deletion or migration is performed.

## Architecture and alternatives
The existing IKeyValueStoragePort and AsyncStorageKeyValueStore remain unchanged. No layer
points outward, no new abstraction or pattern is introduced, and variant registrations remain
independent of the storage detail. Do not change swallowed-error behavior or add a new native
build merely to mask this version mismatch. Broad Expo --fix and audit fixes are out of scope.
Rollback restores only the manifest/lock and documentation; it would restore the mismatch.

## Verification
Observed RED: CI=1 npx --no-install expo install @react-native-async-storage/async-storage --check
reported installed 3.1.1 versus expected 2.2.0 and exited 1 before the change.
Observed GREEN: the same targeted check exits 0 with installed 2.2.0; the parent repeated it.
Clean installation, focused session/history checks (2 suites/6 tests), full 19 startup tests plus
87 Jest suites/614 tests, typecheck and lint passed. Lint retains five pre-existing max-lines
warnings. Independent actual-package-JS native-contract verification passed: against a simulated
Expo-Go-like RNCAsyncStorage boundary, the original 3.1.1 package rejects with a missing
RNAsyncStorage bridge, while installed 2.2.0 round-trips and removes a value successfully.
The probe loads the actual native-platform package code, not the global Jest package mock.
One initial full-test attempt failed five startup fixtures because the test worker injected
EXPO_NO_DOTENV=1, suppressing mocked environment-file enumeration. The unchanged suite passed
after removing that worker-only flag; no assertions or application source were changed.
Jest globally mocks the whole AsyncStorage package, so ordinary unit success is not native proof.
The independent probe must load actual package JS with only the old native bridge simulated;
physical-device persistence and app-to-Render synchronization still require a phone test.
The full Expo checker also flags five unrelated pre-existing recommendations (Expo, SecureStore,
StatusBar, React Native and jest-expo); do not claim a clean full check or auto-update them.
The client full audit still reports 34 affected packages (32 moderate, one high, one critical);
the omit-dev audit reports 11 (nine moderate, one high, one critical). These require separate
reachability/toolchain triage; they are not fixed or certified safe by this compatibility change.
Risk: item 5 (native dependency and development environment).

## Sources and assistance
- [Expo AsyncStorage reference](https://docs.expo.dev/versions/latest/sdk/async-storage/)
- [Expo immutable dependency checks](https://docs.expo.dev/more/expo-cli/#install)
- Codex assisted with the explicitly authorized local compatibility correction and verification.

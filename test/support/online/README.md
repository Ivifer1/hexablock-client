# Online test support

Test-only APIs and mothers for preparing online Sort matches and asserting observable outcomes.
They keep scenario construction and collaborator wiring out of the application tests; they do not
simulate or certify a live backend.

- [MatchTestAPI.ts](MatchTestAPI.ts) and [MatchMother.ts](MatchMother.ts) — match setup, actions and assertions.
- [OnlineResultTestAPI.ts](OnlineResultTestAPI.ts) — confirmed result and ranking scenarios.
- [Root online test catalogue](../../README.md) — linked cases and coverage limits.

# Online application tests

Application-level scenarios for the client's online Sort match flow and confirmed result handling.
They cover client behavior with controlled collaborators, not backend game rules or a live server.

- [sort-match.test.ts](sort-match.test.ts) — joining, moves, recovery, deadlines, outcomes and session changes.
- [online-composition.test.ts](../../infrastructure/online/online-composition.test.ts) — confirmed results, ranking and campaign integration.
- [Root online test catalogue](../../README.md) — scenario cases, boundaries and run commands.
- [Testing APIs](../../support/online/README.md) — test-only construction and assertions.

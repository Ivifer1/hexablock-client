# Change record: integrate the complete client test catalogue

Status: PROPOSED
Date: 2026-12-12
Branch: test/client-business-rules-main

## Authorized scope

Integrate the published `test/client-business-rules` history into current `main`, preserving online
Sort and teammates' recent changes. The maintainer explicitly accepted one size-exception PR.
This changes tests and documentation only; no production proposal or new gameplay rule is introduced.
Existing use-case coverage includes start/play/history/progress and level loading (UC-001–UC-004).

## Integration

- Start from main `9f37193` and merge the original branch `3e6ac0b`, retaining its commits.
- Resolve the two overlapping documentation files by preserving both sets of entries.
- Keep domain cases D01–D149 and application cases A01–A15; continue online cases at A16–A36.
- Keep online technical cases T01–T06 separate and add online links to the folder guides.
- Retain Object Mothers and independent Testing APIs alongside business-language stories.
- Preserve production files, dependencies, startup configuration, CI and all online tests unchanged.

## Design and risk

No new architecture, ports, patterns or public production contracts. The test-only support retains
preparation/assertions outside the clean stories. No claim of exhaustive domain, phone or live-server
coverage is made. Risk: none (test/documentation-only integration).

## Verification

Existing authored scenarios provide integration proof; no new business behavior or meaningful new
RED step applies. Run the combined suite, typecheck and lint; validate relative catalogue links and
case identifiers. Exact results and CI are reported in the PR, not inferred from historic counts.
Native review follows the user's current switch; no approval is implied by this record.

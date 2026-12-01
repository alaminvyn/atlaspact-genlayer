# Verification

## Prepared evidence

| Case | Git commit | Expected outcome |
| --- | --- | --- |
| Berlin reference release | `ca9e9e29e69e9d11b8d7c83495a33c99e3e08e9f` | APPROVED |
| Restricted data terms | `a3001b970071597dccc848d2e02304ce494b395b` | BLOCKED |
| Conflicting provenance | `622372959691fd135181b005cdca9a772747bb98` | REVIEW |

[Exact file hashes and evidence digests](../public/verification/scenarios.json) · [Policy bytes and digest](../public/verification/policy.json)

The fixtures are modeled inputs to the same contract rubric. The Berlin sample derives from an attributed OpenStreetMap point. The other inputs use synthetic artifacts and explicitly fictional claims.

## Local evidence

Direct-mode tests use fixture bytes and scripted model outputs. Validator replays verify comparison behavior. They do not establish actual hosted model agreement. Browser tests use an injected test provider for the wallet smoke. They never request a signature. See [local QA evidence](../artifacts/README.md).

## Hosted evidence

Network is Hosted Studionet, chain `61999`. Actual deployment, scenario receipts, fee profile and final state will be captured here after authorization. The [verification index](../public/verification/index.json) begins with zero verified records. No expected case is represented as a finalized result.

### Local and unsigned Studio results

- Official GenVM lint and runner validation passed.
- 19 direct contract cases and 5 frontend domain tests passed.
- Three browser checks passed across the desktop reviewer flow, 390 px mobile layout, and injected-wallet smoke. Desktop, mobile, and evidence screenshots are available in `artifacts/`.
- The exact contract source loaded successfully through Hosted Studionet’s unsigned schema RPC. The official Transaction Kit returned a verified deployment-policy quote. That quote was a network preset.
- The read-only hosted integration suite skipped the receipt-driven tests until verified transaction identifiers are available. The resulting empty fee profile is excluded from published evidence.
- npm advisory audit found zero known advisories after scoped fixes to the CLI’s dev tooling. The Python environment passed dependency consistency checks.

### Published fixture verification

The public GitHub branch matched the local checkpoint. All 15 fixture files returned their expected SHA-256 over anonymous commit-pinned raw URLs. An unsigned GenVM rehearsal executed the shared fetch, policy, and classification functions against each public case. The three rehearsals matched APPROVED, BLOCKED, and REVIEW. These were non-persisting exercises of the evaluator and are separate from finalized validator consensus and registry reads.

### Wallet rejection and retry checks

MetaMask reported EIP-1193 `4100` before a transaction hash was returned. The account's Studio latest and pending nonces were zero and its outgoing transaction history was empty. The pinned Kit reproduced the error transport with an intercepting mock provider. It generated the expected Studionet account, destination, and signing method, then stopped at the mock. Browser tests checked explicit MetaMask routing even with Brave at the shared alias. The repaired application reached a verified MetaMask fee quote in the actual Brave profile without submitting a transaction.

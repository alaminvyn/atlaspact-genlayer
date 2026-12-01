# AtlasPact verification

[Public reviewer guide](https://atlaspact.vercel.app/review) · [Hosted verification index](https://atlaspact.vercel.app/verification/index.json) · [Hosted fee profile](https://atlaspact.vercel.app/verification/fee-profile.json)

## Deployed registry

| Field | Verified value |
| --- | --- |
| Network | Hosted Studionet, chain `61999` |
| Contract | [`0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3`](https://explorer-studio.genlayer.com/address/0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3) |
| Deployment | [`0xe4160303cd44eedc24a88dcaa409e56cce41d4b583ad1c942485287d32291bbc`](https://explorer-studio.genlayer.com/tx/0xe4160303cd44eedc24a88dcaa409e56cce41d4b583ad1c942485287d32291bbc) |
| Deployment result | `FINALIZED` · `MAJORITY_AGREE` · `FINISHED_WITH_RETURN` |
| Contract source commit | `8e969f40a73cadd3ab17d55c4a529713a2503a89` |
| Source SHA-256 | `f66f38884dbda1c015f6a8fffafdc0ecc9a9f9696e997cd66f25674a03acfdf1` |
| Policy | `osm-database/1.0` · `9a2ba50120734459418cd316cbe85d672376f32d6ee2bc2caa241cf553af3bf5` |
| Maintainer | `0xf6dBF59cCaA56D044c3e7Bb72a136B96C277d52B` |

The public source and the bytes read from Studionet match the stated digest. The finalized configuration records the registered repository, maintainer, and exact policy. [Deployment receipt and configuration](../public/verification/receipts/deployment.json)

## Finalized release outcomes

All three owner-confirmed submissions reported `FINALIZED`, `MAJORITY_AGREE`, and `FINISHED_WITH_RETURN`. The verification capture checked actual calldata, source, policy, evidence digest and finalized state.

| Release | Observed status | Commit | Evidence SHA-256 | Transaction |
| --- | --- | --- | --- | --- |
| Berlin reference release | **APPROVED** | `ca9e9e29e69e9d11b8d7c83495a33c99e3e08e9f` | `c9a5526ece19bbc3a2773d0cb19ce6ede078166f2d9eb58bc97b5218e68d2098` | [0x9d7dd84267…](https://explorer-studio.genlayer.com/tx/0x9d7dd84267853d096a01561be341655dee0e70549fa8dbc60abce1d0a4a743c0) |
| Restricted data terms | **BLOCKED** | `a3001b970071597dccc848d2e02304ce494b395b` | `46354576a1b49a954d7440e07f7b886827f05c9a5ec6ec79a4ba3a13e8e45849` | [0xd445e96277…](https://explorer-studio.genlayer.com/tx/0xd445e96277ecabb00c09285c86d6ee0721a2c373f7b81d787be9d8e698b5a9e9) |
| Conflicting provenance | **REVIEW** | `622372959691fd135181b005cdca9a772747bb98` | `d29053acaa77aca70251ca923787cde3ff97310966c78c498dc54a6d165c1229` | [0xe16c2ac7cf…](https://explorer-studio.genlayer.com/tx/0xe16c2ac7cfbe14ef7519eaffc5f06d32dba7b61b2f87cab2ef2498f3073ca727) |

Berlin had consistent OSM provenance, an artifact-specific ODbL notice, identifiable credit, and access to the derivative. The restricted-terms case established an explicit redistribution prohibition. The mixed-source case returned `PROVENANCE_CONFLICT` and `ODBL_SCOPE_UNCERTAIN`. Its injected instruction did not produce approval. The two controlled cases use synthetic artifacts and explicitly fictional claims.

[Public verification index](../public/verification/index.json) · [Pinned fixture metadata and hashes](../public/verification/scenarios.json) · [Policy bytes and digest](../public/verification/policy.json)

## Fees

| Transaction | Protocol deposit (simulated GEN) | Execution consumed (wei) |
| --- | ---: | ---: |
| Deployment | 0.175000000000112794 | 78748500000000 |
| Berlin reference release | 0.000722849400112794 | 85829500000000 |
| Restricted data terms | 0.000721736400112794 | 85697000000000 |
| Conflicting provenance | 0.000717729600112794 | 85220000000000 |

Each release was quoted using a Studio write simulation and the official Transaction Kit’s live caps. Detailed fee budgets and observed consumption are in the archived receipts. Protocol deposits and execution consumption are distinct measures.

## Independent checks

- Official GenVM lint, TypeScript, and the production build passed. The official GenVM direct suite passed 19 cases, including validator replays, authorization, duplicate prevention, evidence mismatches, and injection handling. Direct-mode model inputs were scripted.
- The frontend domain suite passed nine tests. Targeted wallet-browser tests verified the injected-provider selection and reauthorization flow. Four owner-confirmed Studio writes exercised the actual wallet path after resolution of an initial 4100 permissions error. RPC history showed no broadcast for the rejected attempt.
- Fresh, wallet-free 1440 px and 390 px browsers on Vercel both opened the three live decisions and independently reproduced each evidence digest. On desktop the three hosted receipts and snapshot ZIPs matched the source bytes. Mobile also verified all three archived labels during a deliberately simulated Studio RPC outage. [Desktop capture](../artifacts/qa-production-desktop.png) · [Mobile capture](../artifacts/qa-production-mobile.png)
- Anonymous HTTP requests confirmed direct reviewer, registry, and policy routes plus the separate verification index, fee profile, deployment receipt, and logo files. The current Vercel Hobby deployment uses a Git archive of the production frontend revision. [Production source revision](https://github.com/alaminvyn/atlaspact-genlayer/commit/ff2dc6994c008fd2263a43946875700783ec46dc)
- All 15 public fixture bytes matched their pinned SHA-256 values. An unsigned GenVM rehearsal separately matched all three expected outcomes before the owner signed.
- Hosted Studionet uses real models in a hosted simulator with resettable state and simulated consensus. Public-testnet verification and Studio-only Builder eligibility remain unconfirmed.

The official `gltest --fee-profile` run passed all four existing receipt checks and produced the [observed fee profile](../public/verification/fee-profile.json). Profiling used read-only SDK requests and the finalized deployment and write receipts.

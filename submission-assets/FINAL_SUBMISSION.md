# AtlasPact Builder submission

| Field | Value |
| --- | --- |
| Project | AtlasPact |
| Portal-ready logo | `/Users/alamin/atlaspact-genlayer/submission-assets/project-logo.png` |
| Primary category | Governance — recommended for owner selection |
| Secondary categories | Public Goods, Data & Analytics — recommended for owner selection |
| Public website | Pending authorized production deployment |
| Public GitHub repository | [alaminvyn/atlaspact-genlayer](https://github.com/alaminvyn/atlaspact-genlayer) |
| Technology | GenLayer Intelligent Contract, GenVM Python v0.4.0, TypeScript, React, Vite, GenLayerJS and official Transaction Kit |
| Network | Hosted Studionet, chain ID 61999 |
| Contract and explorer | [0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3](https://explorer-studio.genlayer.com/address/0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3) |
| Transaction evidence | [Deployment and three finalized receipts](../docs/VERIFICATION.md) |
| Final source commit | Contract source `8e969f40a73cadd3ab17d55c4a529713a2503a89`; production frontend revision to be recorded after hosting verification |

## One-liner

AtlasPact verifies commit-pinned OpenStreetMap release evidence through GenLayer consensus and records a version-specific screening decision.

## Description

AtlasPact screens one registered repository’s OpenStreetMap-derived database releases against a frozen ODbL rubric. GenLayer validators independently retrieve commit-pinned files, confirm byte-level integrity, and evaluate provenance, artifact licensing, attribution, and derivative access. The contract maps grounded agreement to APPROVED, BLOCKED, or REVIEW and records it against the exact release. Reviewers can inspect the evidence and reproduce its digest without a wallet. AtlasPact provides scoped registry screening and carries no legal certification.

## Reviewer instructions

1. Open the public app and choose **Reviewer guide**.
2. Open the Berlin, restricted-terms, and mixed-provenance cases.
3. Inspect the exact commit and expand the evidence files. Download the snapshot and select **Recompute evidence digest**.
4. For verified outcomes, inspect the citations, receipt, execution result and Studio contract record. Follow the explorer links to reconcile the finalized decision.
5. Read the versioned screening policy and the simulator disclosure.

## Expected outcome

The Berlin release should be APPROVED, the synthetic redistribution conflict BLOCKED, and the synthetic provenance conflict REVIEW. A completed case exposes its evidence hashes, grounded findings, finalized registry record and receipt. Prepared outcomes are labeled as expected until verified.

## Testing and network disclosure

The direct-mode suite checks deterministic controls and leader/validator replay with mocked outputs. Hosted Studionet runs real model calls in a resettable simulator with simulated consensus. Public-testnet verification and Studio-only Builder eligibility remain unconfirmed. The deployment and all three submissions finalized with successful execution and simulated majority agreement. The captured receipts and finalized state are linked above.

# AtlasPact

AtlasPact screens one public repository’s OpenStreetMap-derived database releases. It binds a registry decision to the full Git commit, exact evidence bytes, and frozen screening rubric. Reviewers can independently inspect the files, reproduce the hashes, and verify any finalized results without a wallet.

GenLayer performs the judgment that requires interpretation. A leader and validators independently retrieve the evidence and apply the same rubric to provenance, licensing, attribution, and availability. The contract verifies their grounded findings and derives **APPROVED**, **BLOCKED**, or **REVIEW** through deterministic rules.

## Deployment

[Live application](https://atlaspact.vercel.app/) · [Wallet-free reviewer guide](https://atlaspact.vercel.app/review)

**Target** Hosted Studionet, chain `61999`. It uses real model calls through hosted simulated consensus and resettable state. Public-testnet verification and Builder Program eligibility remain unconfirmed.

The current contract identity, receipts and release records are in [the public verification index](public/verification/index.json) and [verification report](docs/VERIFICATION.md). The Studio registry finalized its deployment and all three fixture submissions. Berlin was APPROVED, the restricted-terms case was BLOCKED, and the mixed-provenance case was REVIEW. [Studio contract](https://explorer-studio.genlayer.com/address/0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3)

## Start locally

Use Node 24, pnpm 11.25.0, and Python 3.12.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.lock
GENVM_VERSION=v0.6.0-rc14 .venv/bin/genvm-lint check contracts/atlaspact.py
GENVM_VERSION=v0.6.0-rc14 .venv/bin/pytest tests/direct -q
```

Run the browser tests after building with `pnpm exec playwright test`. Set `ATLASPACT_CHROMIUM` to an existing Chrome or Chromium executable, or install the Playwright Chromium browser. On macOS, use an official Node runtime if an application-bundled Node refuses to load the Vite native module.

The GenLayer dependencies are pinned in the package and Python lockfiles. The contract pins a specific Python runner hash for GenVM v0.4.0. [Architecture and consensus](docs/ARCHITECTURE.md) · [Reviewer guide](docs/REVIEWER_GUIDE.md) · [Policy](docs/POLICY.md) · [Security](docs/SECURITY.md)

## Limits

AtlasPact records screening outcomes in its own registry. The pilot covers small, checked-in GeoJSON point releases. It cannot authenticate undisclosed provenance, guarantee availability beyond the inspected files, certify legal compliance, or control publication elsewhere.

The Berlin evidence derives from OpenStreetMap and is distributed with its attribution and ODbL notice. The restricted and mixed-source examples use original synthetic data and hypothetical claims. [Fixture documentation](fixtures/README.md)

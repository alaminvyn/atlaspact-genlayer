# AtlasPact progress

## Budget and scope

- Budget before implementation was conservatively estimated at 5 h 25 min, reserving up to 35 min for the two completed feasibility assessments. Exact prior active time is unavailable.
- Local implementation and tests are authorized. Public GitHub publication, Studionet transactions and signatures, and Vercel deployment are separate owner-controlled steps.
- Hosted Studionet chain ID 61999 is the selected simulator. The completed feasibility checks reached its schema RPC, loaded the pinned runner, fetched a commit-pinned GitHub fixture inside GenVM, and read the fee policy. The IncidentBond alternative was closed.

## Resume

- Work in this dedicated checkout on `main`. Run `git status --short --branch` and `git log -4 --oneline` to confirm the checkpoint.
- This initial checkpoint carries no public identifiers or transaction evidence. Update this file as tests and deployments are verified.

## Verified local checkpoint

- Implemented the Python contract, three distinct fixture commits, reproducible snapshots, responsive app, official Transaction Kit integration, local and read-only tests, and submission draft.
- Linter, TypeScript and Vite build, 19 direct and 5 domain tests, and 3 browser cases passed. Source schema and an unsigned Kit deployment quote were confirmed on Studionet.
- Logo is `submission-assets/project-logo.png`, 1024 × 1024, transparent PNG, 31,074 bytes. Browser screenshots are in `artifacts/`.
- The owner authorized initial public GitHub publication to the signed-in personal account after local checks. The authenticated GitHub login is `alaminvyn`. Studionet sends and Vercel production deployment require separate authorization.
- Active time at this checkpoint is estimated at 1 h 10 min including prior assessments. About 4 h 50 min of the original approved budget remains.

## Next authorized step

Publish the verified `main` branch to the new public repository. Compare the remote `main` SHA and all five raw files at each of the three fixture commits. Request owner authorization and wallet confirmation for the single Hosted Studionet deployment and three submissions only after the public fixtures are reachable. Start the local preview using `pnpm preview` and open `/setup` for deployment. Capture actual records with `scripts/capture-studionet.mjs`. Keep archived and live records distinct. Production Vercel deployment and major public updates remain owner-controlled.

- Verified source checkpoint: `8e969f40a73cadd3ab17d55c4a529713a2503a89` on `main`.

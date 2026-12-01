# AtlasPact progress

## Budget and scope

- Budget before implementation was conservatively estimated at 5 h 25 min, reserving up to 35 min for the two completed feasibility assessments. Exact prior active time is unavailable.
- Local implementation and tests are authorized. Public GitHub publication, Studionet transactions and signatures, and Vercel deployment are separate owner-controlled steps.
- Hosted Studionet chain ID 61999 is the selected simulator. The completed feasibility checks reached its schema RPC, loaded the pinned runner, fetched a commit-pinned GitHub fixture inside GenVM, and read the fee policy. The IncidentBond alternative was closed.

## Resume

- Work in this dedicated checkout on `main`. Run `git status --short --branch` and `git log -4 --oneline` to confirm the checkpoint. The latest section below records the current state.
- The contract deployment and three submissions are complete. Verify their preserved records using `docs/VERIFICATION.md` and `public/verification/`. The section headings below preserve the order of earlier checkpoints.

## Verified local checkpoint

- Implemented the Python contract, three distinct fixture commits, reproducible snapshots, responsive app, official Transaction Kit integration, local and read-only tests, and submission draft.
- Linter, TypeScript and Vite build, 19 direct and 5 domain tests, and 3 browser cases passed. Source schema and an unsigned Kit deployment quote were confirmed on Studionet.
- Logo is `submission-assets/project-logo.png`, 1024 × 1024, transparent PNG, 31,074 bytes. Browser screenshots are in `artifacts/`.
- The owner authorized initial public GitHub publication to the signed-in personal account after local checks. The authenticated GitHub login is `alaminvyn`. Studionet sends and Vercel production deployment require separate authorization.
- Active time at this checkpoint is estimated at 1 h 10 min including prior assessments. About 4 h 50 min of the original approved budget remains.

## Initial publication plan

Publish the verified `main` branch to the new public repository. Compare the remote `main` SHA and all five raw files at each of the three fixture commits. Request owner authorization and wallet confirmation for the single Hosted Studionet deployment and three submissions only after the public fixtures are reachable. Start the local preview using `pnpm preview` and open `/setup` for deployment. Capture actual records with `scripts/capture-studionet.mjs`. Keep archived and live records distinct. Production Vercel deployment and major public updates remain owner-controlled.

- Verified source checkpoint: `8e969f40a73cadd3ab17d55c4a529713a2503a89` on `main`.

## Published evidence and rehearsal

- GitHub publication is verified at [alaminvyn/atlaspact-genlayer](https://github.com/alaminvyn/atlaspact-genlayer). Remote and local `main` matched `7051327dc9f3ffa4be1716a2db6f649bf279824e`. Anonymous fetches reproduced all 15 pinned file hashes across the three fixture commits.
- The owner authorized one Hosted Studionet deployment and three fixture submissions. All wallet signatures remain owner actions. The setup page is open in Brave on `http://127.0.0.1:4183/setup` with the correct repository and a verified simulated GEN fee quote.
- Three unsigned, non-persisting GenVM rehearsals using the public fixture bytes matched APPROVED, BLOCKED, and REVIEW. They exercise model-backed evaluation and provide no finalized registry state or transaction receipt.
- Actual deployment capture requires the finalized transaction ID. Once captured, rebuild the local preview with the generated index, open `/submit`, and finish the three rehearsed submissions with the same maintainer wallet.

## Wallet retry checkpoint

- The first wallet attempt returned EIP-1193 `4100` at `eth_sendTransaction`. MetaMask showed no Studionet activity. The intended account's latest and pending nonces were zero, and Studio account history contained no outgoing transaction.
- The Brave default is Extensions with Brave Wallet fallback. Actual EIP-6963 discovery on the refreshed local application identified MetaMask. The former provider's identity at the time of rejection could not be established retrospectively.
- The local wallet patch selects the announced provider, supports owner-initiated reauthorization, scopes the quote to that provider and account, validates before forwarding the single signed request, and captures the hash as soon as the wallet returns it.
- The repaired local setup in Brave showed the verified Studionet deployment fee review for MetaMask. The retry is staged for the owner to approve. A finalized transaction ID is still required.
- The public GitHub checkpoint remains `7051327dc9f3ffa4be1716a2db6f649bf279824e`. The current wallet repair is local until a public update is authorized. The original contract source and all fixture commits remain the basis for the deployment.

## Finalized registry checkpoint

- The owner-approved deployment finalized on Hosted Studionet 61999 at `0x17215D75af267d12ECeBf0780461b7FB5ABbD1b3`. Deployment transaction `0xe4160303cd44eedc24a88dcaa409e56cce41d4b583ad1c942485287d32291bbc` returned `FINISHED_WITH_RETURN` with `MAJORITY_AGREE`.
- The deployed source matched commit `8e969f40a73cadd3ab17d55c4a529713a2503a89` and SHA-256 `f66f38884dbda1c015f6a8fffafdc0ecc9a9f9696e997cd66f25674a03acfdf1`. Finalized `get_config` verified the repository, maintainer, policy version and policy digest. The deployment receipt and readback are in `public/verification/receipts/deployment.json`.
- The local build now targets the verified deployment. The three previously authorized fixture writes still require separate owner wallet confirmations.

## Finalized release and hosting checkpoint

- The three owner-confirmed Studio transactions finalized and produced the recorded outcomes APPROVED, BLOCKED, and REVIEW. The verification report links each actual transaction, its commit, evidence digest, fee accounting, and finalized state.
- Wallet-free local production QA passed for live desktop reading and archived mobile fallback. The owner authorized the final GitHub update and a free Vercel production deployment. The preferred hostname is `atlaspact.vercel.app`, subject to availability.
- Public GitHub `main` was independently confirmed at `be5cde5c30fab4727bf9532e57d6c3a2dc71cf89`. Anonymous downloads matched the verification index, fee profile, four receipts, and portal logo byte for byte.

## Production delivery

- Vercel Hobby initially deployed [AtlasPact](https://atlaspact.vercel.app/) from a Git archive of `be5cde5c30fab4727bf9532e57d6c3a2dc71cf89` after the owner's authorization. Vercel Drop used the public revision without new GitHub App access. The project has no Git-triggered auto-deploy.
- The current Vercel production frontend uses the approved archive of `ff2dc6994c008fd2263a43946875700783ec46dc`.
- Anonymous production desktop and mobile QA verified all three live decisions, reproduced the evidence digests and checked for horizontal overflow. The mobile fallback passed with Studio RPC deliberately blocked. Production screenshots and the verification report are preserved in Git.
- The submission package has the production URL, public evidence, exact source revisions, and the verified 1024 × 1024 transparent PNG. It fits all three field limits. The readiness verdict is CONDITIONAL GO pending confirmation that the Builder Program accepts Hosted Studionet. Submission belongs to the owner.
- Estimated active work was about 2 hours including the feasibility allowance, leaving about 4 hours of the original budget. Exact active time is unavailable. AtlasPact delivery is complete. Use the submission package and the public reviewer guide for owner review.

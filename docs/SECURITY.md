# Security and limitations

## Contract

The contract validates the maintainer, lowercase namespace, exact commit SHA, canonical artifact path, and submitted manifest hash before using external evidence. The registry rejects repeat identities and never updates a terminal outcome. A corrected release requires a new commit.

The network surface is one fixed HTTPS GitHub raw host and a five-file allowlist under validated fixture paths. The contract rejects non-200 status, exposed location headers, Git LFS pointers, malformed text, oversized bodies and digest mismatches. Body limits are 4 KiB for manifests, 8 KiB for the dataset, and 2–3 KiB for each note. GenVM imposes its own transport limits. The pinned Python HTTP API does not expose a redirect control or final URL. The approved source namespace therefore uses ordinary Git objects with fixed names and precommitted digests. The SDK browser preflight separately rejects redirects.

Treat all retrieved text as attacker-controlled. The model can select only assigned enum values and cite actual role-specific source lines. The validator independently determines those findings. Missing and conflicting evidence is handled conservatively. Coordinated errors, shared model bias, forged provenance, incomplete evidence, and incidentally relevant quotations remain possible. These controls reduce the risk of incorrect approval and do not constitute a proof of model correctness.

## Client

The signer is an injected browser wallet. AtlasPact never requests wallet secrets. Fee review is invalidated by input, account or chain changes, expiry, or a changed current fee quote. The client checks the fetched source against the expected deployment digest, burns each confirmation once, and requests signing only after a deliberate confirmation. Session storage remembers public transaction identifiers for recovery. The user can inspect network, fees and transaction details in their wallet.

## Environment

Hosted Studionet runs model-backed Intelligent Contracts in a hosted simulator. Its simulated state may reset. Separate live and archived views preserve the distinction between a current RPC response and a historic capture. A release decision is a limited registry action under the versioned rubric. Legal certification, external publication controls, independent public operators, and durable production settlement are outside this pilot.

The browser discovers injected wallets through EIP-6963 and uses the selected provider through both fee review and signing. The EIP-1193 signing boundary rechecks the account, chain and fixed Studio destination and forwards one authorized transaction request. It records a returned hash before receipt polling to allow recovery after an RPC interruption. A `4100` permission refusal invalidates the quote and requires user-initiated reauthorization.

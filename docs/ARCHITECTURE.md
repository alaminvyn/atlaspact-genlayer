# Architecture

```mermaid
flowchart LR
  W[Registered maintainer wallet] --> S[Commit, artifact and manifest hash]
  S --> C[AtlasPact Intelligent Contract]
  C --> G[Commit-pinned GitHub raw files]
  C --> L[Independent leader and validator evaluations]
  G --> L
  L --> E[Compare digest and grounded findings]
  E --> R[Deterministic registry decision]
  R --> B[Wallet-free reviewer]
```

## Registry and authorization

The constructor registers one validated `owner/atlaspact-genlayer` namespace and one maintainer. The address is stored in a typed GenVM field. The sole state-changing method requires that caller before any web or model execution. A release ID is the SHA-256 of the domain-separated repository, commit, and artifact path. State changes are atomic. Unique terminal records have no administrative overwrite route. Releases can be read individually or in pages of up to 12.

## Evidence

A submitted SHA-256 identifies the manifest. AtlasPact constructs each URL from the registered repository, full commit, canonical fixture directory, and fixed filename. The manifest supplies exact SHA-256 commitments for four associated files. A `null` commitment declares absence. Each byte sequence is hashed before decoding, interpretation, or model access.

The evidence digest is SHA-256 over UTF-8 `atlaspact:evidence:v1\n` followed by one sorted line per full repository path, consisting of the path, TAB, lowercase hash or `-`, and LF. The release identifier uses `atlaspact:release:v1\n` plus the repository, commit, and path in that order, each followed by an LF.

## Equivalence Principle

`gl.vm.run_nondet` wraps the complete evidence fetch and evaluation. A validator receives the leader result through the VM but reexecutes the same task without feeding that result to its model. The validator compares the independent file hashes, evidence digest, missing-file set, format result, and five normalized findings. References use role-specific source lines that resolve to exact text. Positive license and attribution claims have additional URI checks. Matching on verdict text or output shape alone would not meet the validator rule.

The deterministic write gate maps agreed findings to status. Supported OSM scope and provenance are required before the license analysis can produce a block or approval. A failed run or rejected leader result leaves no terminal record. Missing evidence explicitly committed as missing by the manifest can yield REVIEW. A failed request for a committed file is retryable.

## Wallet boundary

The React app validates inputs, checks RPC network identity, hashes the deployed source, and checks the contract’s registered wallet and policy. Transaction Kit obtains a live fee quote, uses a measured Studio write simulation when screening, and rechecks the quote before requesting a wallet signature. Tracking checks both finalization and successful execution and then reads finalized state. The browser exposes the public Studio deployment and archives through a static Vercel-compatible build.

# How to verify

1. Open **How to verify** in the site footer. Reviewers can use it without a wallet.
2. Open **Berlin reference release**, **Restricted data terms**, and **Conflicting provenance**. The last two use synthetic data and fictional claims. The three cases finalized as APPROVED, BLOCKED, and REVIEW respectively.
3. Open **Evidence files** and expand each input. Download **Snapshot ZIP** and select **Recompute evidence digest**. The file contents and canonical digest should match. The exact commit and artifact appear above the evidence.
4. Compare **Screening decision** with the cited evidence and **Receipt JSON**. The Studio explorer shows `FINALIZED` and `FINISHED_WITH_RETURN` when the receipt is available. Check whether the app labels the record live or archived.
5. Follow **Screening policy** to inspect the version, digest, rubric, and authoritative source links.

Hosted Studionet state can reset. When live reads are unavailable, inspect the [captured verification records](VERIFICATION.md).

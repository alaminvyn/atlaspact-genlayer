# Reviewer guide

1. Open **Reviewer guide** from the application navigation. Wallet access is optional and reserved for the maintainer.
2. Open **Berlin reference release**, **Restricted data terms**, and **Conflicting provenance**. The second and third are controlled scenarios with synthetic data and fictional evidence. Their expected outcomes are APPROVED, BLOCKED, and REVIEW respectively.
3. Open **Evidence files** and expand each input. Download **Snapshot ZIP** and select **Recompute evidence digest**. The file contents and canonical digest should match. The exact commit and artifact appear above the evidence.
4. For an executed case, compare **Screening decision** with the cited evidence lines and **Receipt JSON**. Open the Studio explorer link and verify both `FINALIZED` and `FINISHED_WITH_RETURN`. Check whether the record is marked live or archived.
5. Follow **Screening policy** to inspect the version, digest, rubric, and authoritative source links.

A prepared scenario has a local evidence snapshot and expected outcome. Studio availability and deployment records are listed in [verification](VERIFICATION.md).

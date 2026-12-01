# Evidence

The three downloadable ZIP files in `public/evidence/` contain the exact committed input files and their manifest and evidence digests. Generate them from the tracked commit map with the Python 3.12 interpreter:

```sh
.venv/bin/python scripts/export_evidence.py --commits scripts/scenario-commits.json
```

The digest format is specified in [Architecture](../docs/ARCHITECTURE.md). Hosted deployment and execution captures belong in `public/verification/`, with the public index carrying their provenance. Prepared files establish the inputs. Actual finalized receipts establish execution and registry state.

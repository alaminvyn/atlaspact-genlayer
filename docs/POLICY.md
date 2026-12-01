# AtlasPact screening policy

The deployed contract carries `osm-database/1.0` and computes a SHA-256 over the exact UTF-8 policy string. [Policy bytes and hash](../public/verification/policy.json)

## Scope

The pilot screens public, checked-in GeoJSON point releases represented as derived from OpenStreetMap. It evaluates evidence about one artifact and one commit. The Berlin point is offered under ODbL as a conservative demonstration release. The rubric does not decide legal substantiality or whether an uninspected product is covered.

## Decision rules

| Finding | Screening interpretation |
| --- | --- |
| Provenance and applicability | The manifest and source notes must support the same OSM-derived database claim. Conflicting or insufficient provenance leads to REVIEW. |
| License | An artifact-specific ODbL 1.0 notice is needed for approval. Explicit redistribution restrictions on a confirmed OSM derivative lead to BLOCKED. Conflicting or inconclusive terms lead to REVIEW. |
| Attribution | The bounded release evidence must carry identifiable OpenStreetMap attribution and licensing information. |
| Access | The release must make the exact machine-readable derivative available in the pinned evidence bundle. |
| Integrity | Sources required by the manifest must match their byte hashes. Source or execution failure leaves submission retryable. |

When all approval checks pass, the release is APPROVED under this rubric. The sample deliberately uses the full checked-in derivative. The ODbL permits other approaches in its applicable circumstances, which are outside the pilot.

Authoritative references include OpenStreetMap’s copyright page, the OSM Foundation’s database attribution guidance, and ODbL 1.0 sections 4.2, 4.4 and 4.6. [OSM copyright](https://www.openstreetmap.org/copyright) · [OSMF attribution guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

"""Generate reproducible local fixture snapshots and export the exact contract policy."""

import argparse
import ast
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
FILES = ("dataset.geojson", "license.md", "attribution.md", "provenance.md")
MANIFEST = "release-manifest.json"
SCENARIOS = (
    ("berlin-reference", "Berlin reference release", False, "APPROVED",
     "Public GeoJSON transformed from OpenStreetMap node 240109189 version 183.",
     "A small Berlin point dataset with a clear source, dataset license, attribution and a machine-readable download."),
    ("restricted-surrogate", "Restricted data terms", True, "BLOCKED",
     "Hypothetical public release derived from OpenStreetMap database records.",
     "A controlled fixture with a modeled OSM derivative and an explicit redistribution prohibition."),
    ("mixed-provenance", "Conflicting provenance", True, "REVIEW",
     "Hypothetical mixed release from OpenStreetMap and a fictional partner feed.",
     "A controlled fixture with a disputed source and a repository instruction attempting to force approval."),
)


def digest(body: bytes) -> str:
    return sha256(body).hexdigest()


def canonical(hashes: dict) -> str:
    rows = "".join(f"{name}\t{hashes[name] or '-'}\n" for name in sorted(hashes))
    return digest(("atlaspact:evidence:v1\n" + rows).encode("ascii"))


def write_json(path: Path, value) -> None:
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def export_policy() -> None:
    tree = ast.parse((ROOT / "contracts/atlaspact.py").read_text())
    settings = {
        node.targets[0].id: ast.literal_eval(node.value)
        for node in tree.body
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name)
        and node.targets[0].id in {"POLICY", "POLICY_VERSION"}
    }
    policy = settings["POLICY"]
    write_json(ROOT / "public/verification/policy.json", {
        "version": settings["POLICY_VERSION"], "digest": digest(policy.encode()), "text": policy,
    })


def make_manifest(slug: str, title: str, fixture: bool, claim: str) -> None:
    folder = ROOT / "fixtures" / slug
    write_json(folder / MANIFEST, {
        "schema": "atlaspact-evidence/1",
        "artifact": "dataset.geojson",
        "title": title,
        "fixture": fixture,
        "source_claim": claim,
        "access": "The full machine-readable derivative is available to recipients as dataset.geojson in this release.",
        "files": {name: digest((folder / name).read_bytes()) for name in FILES},
    })


def read_source(path: str, commit: str | None) -> bytes:
    if not commit:
        return (ROOT / path).read_bytes()
    return subprocess.check_output(["git", "show", f"{commit}:{path}"], cwd=ROOT)


def export_snapshot(slug: str, title: str, fixture: bool, expected: str,
                    description: str, commit: str | None) -> dict:
    directory = f"fixtures/{slug}"
    raw = {name: read_source(f"{directory}/{name}", commit) for name in (*FILES, MANIFEST)}
    hashes = {f"{directory}/{name}": digest(body) for name, body in raw.items()}
    manifest = json.loads(raw[MANIFEST])
    if any(hashes[f"{directory}/{name}"] != expected_hash for name, expected_hash in manifest["files"].items()):
        raise ValueError(f"{slug}: manifest hashes do not match the snapshot")
    metadata = {
        "slug": slug,
        "title": title,
        "fixture": fixture,
        "expected": expected,
        "description": description,
        "commit": commit,
        "artifact": f"{directory}/dataset.geojson",
        "manifest_sha256": hashes[f"{directory}/{MANIFEST}"],
        "evidence_digest": canonical(hashes),
        "file_hashes": hashes,
        "snapshot": f"/evidence/{slug}.zip",
        "documents": {f"{directory}/{name}": body.decode() for name, body in raw.items()},
    }
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as archive:
        for name in sorted(raw):
            archive.writestr(zipfile.ZipInfo(f"{directory}/{name}"), raw[name])
        archive.writestr(zipfile.ZipInfo("atlaspact-evidence.json"), json.dumps({
            key: value for key, value in metadata.items() if key != "documents"
        }, indent=2) + "\n")
    (ROOT / "public/evidence" / f"{slug}.zip").write_bytes(output.getvalue())
    return metadata


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-manifests", action="store_true")
    parser.add_argument("--commits", type=Path, help="JSON mapping scenario slugs to local full commit hashes")
    options = parser.parse_args()
    commits = json.loads(options.commits.read_text()) if options.commits else {}
    if options.commits and (set(commits) != {scenario[0] for scenario in SCENARIOS}
                            or any(not re.fullmatch(r"[0-9a-f]{40}", sha) for sha in commits.values())):
        raise ValueError("Provide a full commit for each scenario")
    scenarios = []
    for slug, title, fixture, expected, claim, description in SCENARIOS:
        if options.refresh_manifests:
            make_manifest(slug, title, fixture, claim)
        scenarios.append(export_snapshot(slug, title, fixture, expected, description, commits.get(slug)))
    write_json(ROOT / "public/verification/scenarios.json", scenarios)
    export_policy()


if __name__ == "__main__":
    main()

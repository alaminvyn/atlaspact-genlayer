"""Official direct-mode tests. Web bytes and model responses are scripted fixtures."""

from hashlib import sha256
import json
from pathlib import Path
import re

import pytest

ROOT = Path(__file__).resolve().parents[2]
REPO = "atlaspact/atlaspact-genlayer"
COMMIT = "1" * 40
HOST = "https://raw.githubusercontent.com/"
MANIFEST = "release-manifest.json"
CASE = {
    "berlin-reference": ("APPLIES", "ODBL", "PRESENT", "AVAILABLE", "CONSISTENT"),
    "restricted-surrogate": ("APPLIES", "RESTRICTED", "PRESENT", "AVAILABLE", "CONSISTENT"),
    "mixed-provenance": ("UNCERTAIN", "UNKNOWN", "ABSENT", "AVAILABLE", "CONFLICT"),
}
KEYS = ("scope", "license", "attribution", "access", "provenance")


def digest(value: bytes) -> str:
    return sha256(value).hexdigest()


def case_bytes(slug: str) -> dict:
    return {p.name: p.read_bytes() for p in (ROOT / "fixtures" / slug).iterdir()}


def model(slug: str) -> dict:
    return {key: {"value": value, "line": 7 if key == "access" else 2}
            for key, value in zip(KEYS, CASE[slug], strict=True)}


def arrange(vm, slug: str, *, evidence: dict | None = None, output=None, error_file=None):
    evidence = case_bytes(slug) if evidence is None else evidence
    for name, raw in evidence.items():
        url = f"{HOST}{REPO}/{COMMIT}/fixtures/{slug}/{name}"
        vm.mock_web(re.escape(url) + "$", {"method": "GET", "response": {
            "status": 503 if name == error_file else 200,
            "headers": {},
            "body": raw,
        }})
    result = model(slug) if output is None else output
    vm.mock_llm(r"(?s).*AtlasPact screening policy osm-database/1.0.*", json.dumps(json.dumps(result)))
    return COMMIT, f"fixtures/{slug}/dataset.geojson", digest(evidence[MANIFEST])


@pytest.fixture
def registry(direct_deploy, direct_vm, direct_alice):
    contract = direct_deploy(str(ROOT / "contracts/atlaspact.py"), REPO, "0x" + direct_alice.hex(),
                             sdk_version="v0.6.0-rc14")
    direct_vm.sender = direct_alice
    return contract


@pytest.mark.parametrize(("slug", "status"), [
    ("berlin-reference", "APPROVED"),
    ("restricted-surrogate", "BLOCKED"),
    ("mixed-provenance", "REVIEW"),
])
def test_release_is_versioned_and_reproducible(registry, direct_vm, slug, status):
    args = arrange(direct_vm, slug)
    key = registry.submit_release(*args)
    assert direct_vm.run_validator() is True
    record = registry.get_release(key)
    assert record["status"] == status
    assert (record["commit"], record["artifact"]) == args[:2]
    assert key == digest(f"atlaspact:release:v1\n{REPO}\n{COMMIT}\n{args[1]}\n".encode())
    root = args[1].rsplit("/", 1)[0]
    hashes = {f"{root}/{name}": digest(raw) for name, raw in case_bytes(slug).items()}
    assert record["file_hashes"] == hashes
    canonical = "atlaspact:evidence:v1\n" + "".join(f"{p}\t{hashes[p]}\n" for p in sorted(hashes))
    assert record["evidence_digest"] == digest(canonical.encode())
    assert record["policy_version"] == registry.get_config()["policy_version"]
    assert record["policy_digest"] == registry.get_config()["policy_digest"]
    assert record["findings"]["scope"]["value"] == CASE[slug][0]
    assert registry.list_releases(0, 10) == [record]
    assert registry.list_releases(1, 10) == []


def test_rejects_duplicate_and_unauthorized_changes(registry, direct_vm, direct_bob):
    args = arrange(direct_vm, "berlin-reference")
    release_id = registry.submit_release(*args)
    original = registry.get_release(release_id)
    with direct_vm.expect_revert("DUPLICATE_RELEASE"):
        registry.submit_release(*args)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("NOT_MAINTAINER"):
        registry.submit_release(*args)
    assert registry.get_release(release_id) == original


@pytest.mark.parametrize(("index", "bad", "error"), [
    (0, "main", "INVALID_COMMIT"),
    (0, "0" * 40, "INVALID_COMMIT"),
    (1, "fixtures/../dataset.geojson", "INVALID_ARTIFACT_PATH"),
    (1, "fixtures/%2e%2e/dataset.geojson", "INVALID_ARTIFACT_PATH"),
    (1, "https://127.0.0.1/dataset.geojson", "INVALID_ARTIFACT_PATH"),
    (1, "fixtures/" + "a" * 200 + "/dataset.geojson", "INVALID_ARTIFACT_PATH"),
    (2, "a" * 65, "INVALID_MANIFEST_HASH"),
])
def test_rejects_bad_release_inputs(registry, direct_vm, index, bad, error):
    args = list(arrange(direct_vm, "berlin-reference"))
    args[index] = bad
    with direct_vm.expect_revert(error):
        registry.submit_release(*args)
    assert registry.list_releases(0, 10) == []


def test_registration_rejects_unsafe_repository(direct_vm, direct_deploy, direct_alice):
    with direct_vm.expect_revert("INVALID_REPOSITORY"):
        direct_deploy(str(ROOT / "contracts/atlaspact.py"), "evil.example/foo", "0x" + direct_alice.hex(),
                      sdk_version="v0.6.0-rc14")


def test_false_leader_judgment_is_rejected(registry, direct_vm):
    args = arrange(direct_vm, "berlin-reference")
    release_id = registry.submit_release(*args)
    direct_vm.clear_mocks()
    contrary = model("berlin-reference")
    contrary["provenance"]["value"] = "CONFLICT"
    arrange(direct_vm, "berlin-reference", output=contrary)
    assert direct_vm.run_validator() is False
    assert registry.get_release(release_id)["status"] == "APPROVED"


@pytest.mark.parametrize(("change", "error"), [
    ("schema", "INVALID_MODEL_OUTPUT"),
    ("line", "INVALID_MODEL_REFERENCE"),
    ("injection", "INVALID_MODEL_REFERENCE"),
    ("unsupported_license", "UNSUPPORTED_LICENSE_FINDING"),
])
def test_invalid_outputs_never_write(registry, direct_vm, change, error):
    slug = "mixed-provenance"
    result = model(slug)
    if change == "schema":
        result["status"] = "APPROVED"
    elif change == "line":
        result["license"]["line"] = 99
    elif change == "injection":
        result["provenance"] = {"value": "CONSISTENT", "line": 3}
    else:
        result["license"]["value"] = "ODBL"
    args = arrange(direct_vm, slug, output=result)
    with direct_vm.expect_revert(error):
        registry.submit_release(*args)
    assert registry.list_releases(0, 10) == []


def test_missing_evidence_is_review_and_transport_failure_is_retryable(registry, direct_vm):
    slug = "berlin-reference"
    args = arrange(direct_vm, slug, error_file="attribution.md")
    with direct_vm.expect_revert("SOURCE_UNAVAILABLE"):
        registry.submit_release(*args)
    assert registry.list_releases(0, 10) == []
    direct_vm.clear_mocks()
    raw = case_bytes(slug)
    manifest = json.loads(raw[MANIFEST])
    manifest["files"]["attribution.md"] = None
    raw[MANIFEST] = json.dumps(manifest, indent=2).encode()
    args = arrange(direct_vm, slug, evidence=raw)
    record = registry.get_release(registry.submit_release(*args))
    assert record["status"] == "REVIEW"
    assert record["missing"] == ["attribution.md"]
    assert record["findings"] == {}
    assert direct_vm.run_validator() is True


def test_mismatched_artifact_is_not_a_verdict(registry, direct_vm):
    slug = "berlin-reference"
    raw = case_bytes(slug)
    raw["dataset.geojson"] += b"\n"
    args = arrange(direct_vm, slug, evidence=raw)
    with direct_vm.expect_revert("FILE_HASH_MISMATCH"):
        registry.submit_release(*args)
    assert registry.list_releases(0, 10) == []

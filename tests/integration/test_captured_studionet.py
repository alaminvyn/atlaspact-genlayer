"""Inspect existing Hosted Studio receipts and feed them to the official fee profiler.

This suite only performs public reads. Deployment and writes use the authorized
owner wallet. Run against the populated public verification index.
"""

from hashlib import sha256
from pathlib import Path
import json
import subprocess

import pytest
from gltest.fees import maybe_record_fee_observation

ROOT = Path(__file__).resolve().parents[2]
INDEX = json.loads((ROOT / "public/verification/index.json").read_text())
SDK_READ = """
import { createClient } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
const request = JSON.parse(process.argv[1]);
if (!['eth_chainId', 'eth_getTransactionByHash', 'gen_getContractCode'].includes(request.method)) {
  throw new Error('Unexpected read method');
}
const result = await createClient({ chain: studionet }).request(request);
console.log(JSON.stringify(result));
"""


def _read(method: str, params: list):
    # Studio rejects the generic Python transport from some environments.
    # Reuse the app's pinned SDK for the public reads and let gltest profile them.
    result = subprocess.run(
        ["node", "--input-type=module", "-e", SDK_READ, json.dumps({"method": method, "params": params})],
        cwd=ROOT, capture_output=True, check=True, text=True, timeout=30,
    )
    return json.loads(result.stdout)


def _finalized(tx: str) -> dict:
    raw = _read("eth_getTransactionByHash", [tx])
    assert isinstance(raw, dict)
    assert raw["status"] == "FINALIZED"
    assert raw["txExecutionResultName"] == "FINISHED_WITH_RETURN"
    return raw


@pytest.mark.skipif(not INDEX["deploymentTx"], reason="No authorized Studio deployment has been captured")
def test_captured_deployment():
    import base64

    assert int(_read("eth_chainId", []), 16) == 61999
    code = base64.b64decode(_read("gen_getContractCode", [INDEX["contractAddress"]]))
    expected = sha256((ROOT / "contracts/atlaspact.py").read_bytes()).hexdigest()
    assert sha256(code).hexdigest() == INDEX["sourceSha256"] == expected
    maybe_record_fee_observation("deploy", _finalized(INDEX["deploymentTx"]))


@pytest.mark.parametrize("entry", INDEX["records"])
def test_captured_release(entry):
    raw = _finalized(entry["tx"])
    assert raw["to_address"].lower() == INDEX["contractAddress"].lower()
    assert entry["release"]["evidence_digest"]
    maybe_record_fee_observation("write", raw, method_name="submit_release")

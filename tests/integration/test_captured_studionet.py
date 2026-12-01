"""Inspect existing Hosted Studio receipts and feed them to the official fee profiler.

This suite only performs public reads. Deployment and writes use the authorized
owner wallet. Run against the populated public verification index.
"""

from hashlib import sha256
from pathlib import Path
import json
from urllib.request import Request, urlopen

import pytest
from gltest.fees import maybe_record_fee_observation

ROOT = Path(__file__).resolve().parents[2]
INDEX = json.loads((ROOT / "public/verification/index.json").read_text())
RPC = "https://studio.genlayer.com/api"


def _read(method: str, params: list):
    with urlopen(Request(RPC, data=json.dumps({
        "jsonrpc": "2.0", "id": 1, "method": method, "params": params,
    }).encode(), headers={"Content-Type": "application/json"}), timeout=30) as response:
        reply = json.load(response)
    assert "error" not in reply, reply.get("error")
    return reply["result"]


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

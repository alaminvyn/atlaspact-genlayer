import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHAIN_ID, evidenceDigest, finalizedSuccess, inputError, pinnedFile, quoteIsCurrent, quoteKey,
  releaseId, sha256, validRepository, walletContext,
} from '../../src/domain.ts';
import type { Hex, ReleaseInput } from '../../src/domain.ts';

const cases = JSON.parse(readFileSync('public/verification/scenarios.json', 'utf8'));
const primary = cases[0];
const input: ReleaseInput = { commit: primary.commit, artifact: primary.artifact, manifest: primary.manifest_sha256 };
const wallet = { chain: CHAIN_ID, account: ('0x' + '1'.repeat(40)) as Hex };
const contract = '0x' + '2'.repeat(40);

test('the public snapshots match exact bytes and canonical hashes', async () => {
  for (const fixture of cases) {
    assert.equal(await evidenceDigest(fixture.file_hashes), fixture.evidence_digest);
    for (const [file, body] of Object.entries(fixture.documents)) {
      assert.equal(await sha256(body as string), fixture.file_hashes[file]);
    }
  }
});

test('the immutable ID and evidence URL use only canonical GitHub paths', async () => {
  const repository = 'atlaspact/atlaspact-genlayer';
  assert.equal(await releaseId(repository, input.commit, input.artifact),
    await sha256(`atlaspact:release:v1\n${repository}\n${input.commit}\n${input.artifact}\n`));
  assert.match(pinnedFile(repository, input.commit, input.artifact, true),
    /^https:\/\/raw\.githubusercontent\.com\/atlaspact\/atlaspact-genlayer\/[0-9a-f]{40}\//);
  assert.equal(validRepository('https://evil.example/atlaspact-genlayer'), false);
  assert.throws(() => pinnedFile(repository, input.commit, 'fixtures/x/../../dataset.geojson'));
  assert.ok(inputError({ ...input, commit: 'main' }));
  assert.ok(inputError({ ...input, artifact: 'fixtures/%2e%2e/dataset.geojson' }));
  assert.equal(inputError(input), null);
});

test('price approval expires when identity, contract, arguments, account or chain change', () => {
  const key = quoteKey(wallet, contract, input);
  assert.equal(quoteIsCurrent(key, key, 1000, 1500), true);
  assert.equal(quoteIsCurrent(key, key, 1000, 61_000), false);
  assert.equal(quoteIsCurrent(key, key, 1000, 999), false);
  assert.equal(quoteIsCurrent(key, quoteKey({ ...wallet, chain: 1 }, contract, input), 1000, 1500), false);
  assert.equal(quoteIsCurrent(key, quoteKey({ ...wallet, account: ('0x' + '3'.repeat(40)) as Hex }, contract, input), 1000, 1500), false);
  assert.equal(quoteIsCurrent(key, quoteKey(wallet, '0x' + '3'.repeat(40), input), 1000, 1500), false);
  assert.equal(quoteIsCurrent(key, quoteKey(wallet, contract, { ...input, manifest: 'f'.repeat(64) }), 1000, 1500), false);
});

test('only a finalized and successfully executed receipt can advance verification', () => {
  assert.equal(finalizedSuccess('ACCEPTED', 'FINISHED_WITH_RETURN'), false);
  assert.equal(finalizedSuccess('FINALIZED', 'FINISHED_WITH_ERROR'), false);
  assert.equal(finalizedSuccess('FINALIZED'), false);
  assert.equal(finalizedSuccess('FINALIZED', 'FINISHED_WITH_RETURN'), true);
});

test('wallet discovery reads account and chain without a signature request', async () => {
  const methods: string[] = [];
  const provider = {
    async request({ method }: { method: string }) {
      methods.push(method);
      return method === 'eth_accounts' ? [wallet.account] : '0xf22f';
    },
  };
  assert.deepEqual(await walletContext(provider), wallet);
  assert.deepEqual(methods.sort(), ['eth_accounts', 'eth_chainId']);
});

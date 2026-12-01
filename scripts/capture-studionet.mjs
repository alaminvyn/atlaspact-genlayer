/**
 * Read publicly visible Studio transactions and final state. This script never signs,
 * sends, deploys, finalizes, or appeals a transaction.
 * node scripts/capture-studionet.mjs --repository=owner/atlaspact-genlayer --deployment=0x... \
 *   --berlin-reference=0x... --restricted-surrogate=0x... --mixed-provenance=0x...
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { abi, createClient, isSuccessful } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';

const opts = new Map(process.argv.slice(2).map((arg) => {
  const split = arg.indexOf('=');
  if (!arg.startsWith('--') || split < 0) throw new Error('Use --name=value arguments.');
  return [arg.slice(2, split), arg.slice(split + 1)];
}));
const addressPattern = /^0x[0-9a-fA-F]{40}$/;
const txPattern = /^0x[0-9a-fA-F]{64}$/;
const hash = (value) => createHash('sha256').update(value).digest('hex');
const encodeJson = (value) => JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item, 2) + '\n';
const directory = 'public/verification';
const index = JSON.parse(readFileSync(`${directory}/index.json`, 'utf8'));
const scenarios = JSON.parse(readFileSync(`${directory}/scenarios.json`, 'utf8'));
const policy = JSON.parse(readFileSync(`${directory}/policy.json`, 'utf8'));
const code = readFileSync('contracts/atlaspact.py');
const sourceSha256 = hash(code);
const repository = opts.get('repository') ?? index.sourceRepository;
const deploymentTx = opts.get('deployment') ?? index.deploymentTx;
const sourceCommit = execFileSync('git', ['log', '-1', '--format=%H', '--', 'contracts/atlaspact.py'], { encoding: 'utf8' }).trim();

if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?\/atlaspact-genlayer$/.test(repository ?? '')) throw new Error('Supply the published AtlasPact repository.');
if (!txPattern.test(deploymentTx ?? '')) throw new Error('Supply the actual deployment transaction ID.');
if (opts.has('address') && !addressPattern.test(opts.get('address'))) throw new Error('Invalid contract address.');
if (opts.keys().some((key) => !['repository', 'deployment', 'address', ...scenarios.map(({ slug }) => slug)].includes(key))) {
  throw new Error('Unrecognized capture argument.');
}

const client = createClient({ chain: studionet });
const explorer = 'https://explorer-studio.genlayer.com';
const readFinal = (address, functionName, args = []) => client.readContract({
  address, functionName, args, transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
});

function callFrom(raw, transaction) {
  const nested = raw.data?.calldata ?? raw.consensus_data?.leader_receipt?.find((entry) => entry.execution_result === 'SUCCESS')?.calldata;
  if (typeof nested === 'string') {
    try {
      const full = abi.calldata.decode(Buffer.from(nested.replace(/^0x/, ''), nested.startsWith('0x') ? 'hex' : 'base64'));
      if (full) return full;
    } catch {
      // The SDK-decoded call, when present, is authoritative for alternate receipt encodings.
    }
  }
  return transaction.txDataDecoded?.callData;
}

function receiptEvidence(raw, transaction, tx, call, target) {
  const validators = raw.consensus_data?.votes ?? {};
  const leader = raw.consensus_data?.leader_receipt ?? [];
  return {
    network: 'Hosted Studionet',
    chainId: 61999,
    environment: 'Hosted simulator with simulated consensus',
    observedAt: new Date().toISOString(),
    transaction: tx,
    explorer: `${explorer}/tx/${tx}`,
    target,
    sender: raw.from_address ?? transaction.sender,
    status: transaction.statusName,
    execution: transaction.txExecutionResultName,
    consensus: transaction.resultName ?? raw.result_name,
    consensusVotes: validators,
    leaderResults: Array.isArray(leader) ? leader.map((item) => ({ execution: item.execution_result, result: item.result })) : undefined,
    call,
    fees: raw.fees ?? leader.find?.((entry) => entry.fee_accounting)?.fee_accounting ?? null,
  };
}

async function observeFinalized(tx) {
  if (!txPattern.test(tx)) throw new Error(`Invalid transaction ID: ${tx}`);
  const [transaction, raw] = await Promise.all([
    client.getTransaction({ hash: tx }),
    client.request({ method: 'eth_getTransactionByHash', params: [tx] }),
  ]);
  if (!raw || transaction.statusName !== 'FINALIZED' || transaction.txExecutionResultName !== 'FINISHED_WITH_RETURN' || !isSuccessful(transaction)) {
    throw new Error(`${tx}: ${transaction.statusName} / ${transaction.txExecutionResultName}`);
  }
  return { transaction, raw };
}

const chainId = Number(await client.request({ method: 'eth_chainId' }));
if (chainId !== 61999) throw new Error('Unexpected RPC chain.');
const { raw, transaction } = await observeFinalized(deploymentTx);
const address = opts.get('address') ?? raw.data?.contract_address ?? transaction.txDataDecoded?.contractAddress
  ?? raw.to_address ?? transaction.to_address ?? index.contractAddress;
if (!addressPattern.test(address ?? '')) throw new Error('Studio did not return the contract address. Supply --address from the finalized deployment.');
const [deployed, registry] = await Promise.all([client.getContractCode(address), readFinal(address, 'get_config')]);
if (hash(deployed) !== sourceSha256 || registry.repository !== repository || registry.policy_digest !== policy.digest) {
  throw new Error('Published repository, deployed bytecode source, or policy digest mismatch.');
}
if ((raw.from_address ?? transaction.sender)?.toLowerCase() !== registry.maintainer.toLowerCase()) {
  throw new Error('Deployment sender differs from the registered maintainer.');
}

mkdirSync(`${directory}/receipts`, { recursive: true });
const prior = index.deploymentTx === deploymentTx ? index.records : [];
const captures = new Map(prior.map((entry) => [entry.release.id, entry]));
writeFileSync(`${directory}/receipts/deployment.json`, encodeJson({
  ...receiptEvidence(raw, transaction, deploymentTx, null, address),
  sourceCommit, sourceSha256, registry,
}));
for (const fixture of scenarios) {
  const tx = opts.get(fixture.slug);
  if (!tx) continue;
  const observed = await observeFinalized(tx);
  const to = observed.raw.to_address ?? observed.transaction.recipient;
  if (to?.toLowerCase() !== address.toLowerCase()) throw new Error(`${fixture.slug}: wrong transaction target.`);
  const argumentsExpected = [fixture.commit, fixture.artifact, fixture.manifest_sha256];
  const call = callFrom(observed.raw, observed.transaction);
  const method = call instanceof Map ? call.get('') : call?.[''] ?? call?.method;
  const args = call instanceof Map ? call.get('args') : call?.args;
  if (method !== 'submit_release' || JSON.stringify(args) !== JSON.stringify(argumentsExpected)) {
    throw new Error(`${fixture.slug}: finalized calldata does not match the fixture.`);
  }
  const id = hash(`atlaspact:release:v1\n${repository}\n${fixture.commit}\n${fixture.artifact}\n`);
  const release = await readFinal(address, 'get_release', [id]);
  if (release.id !== id || release.evidence_digest !== fixture.evidence_digest || release.policy_digest !== policy.digest
    || ['APPROVED', 'BLOCKED', 'REVIEW'].includes(release.status) === false) {
    throw new Error(`${fixture.slug}: finalized registry state does not match evidence or policy.`);
  }
  const receipt = `/verification/receipts/${tx}.json`;
  const evidence = receiptEvidence(observed.raw, observed.transaction, tx, { method, args }, address);
  writeFileSync(`public${receipt}`, encodeJson({ ...evidence, release, expectedForComparison: fixture.expected }));
  captures.set(id, { release, tx, receipt, capturedAt: evidence.observedAt, snapshot: fixture.snapshot });
  console.log(`${fixture.slug}: ${release.status} · ${tx}`);
}
writeFileSync(`${directory}/index.json`, encodeJson({
  chainId, contractAddress: address, sourceSha256, sourceCommit, deploymentTx, sourceRepository: repository, records: [...captures.values()],
}));
console.log(`Verified Studionet registry ${address} · ${captures.size} captured release(s).`);

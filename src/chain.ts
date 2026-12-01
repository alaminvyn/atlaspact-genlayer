import { createClient } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';
import type { CalldataEncodable } from 'genlayer-js/types';
import type { FeeSuggestions, PolicyQuote, SubmitInput } from '@genlayer/transaction-kit';

import source from '../contracts/atlaspact.py?raw';
import {
  CHAIN_ID, inputError, isAddress, isDigest, isTx, pinnedFile, sha256, validArtifact,
  validCommit, validRepository,
} from './domain';
import type { Hex, Policy, Publication, Registry, Release, ReleaseInput } from './domain';

export const contractSource = source;
export const readClient = createClient({ chain: studionet });

function isRelease(value: unknown): value is Release {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<Release>;
  return isDigest(record.id) && validRepository(record.repository) && validCommit(record.commit)
    && validArtifact(record.artifact) && isDigest(record.policy_digest) && isDigest(record.evidence_digest)
    && typeof record.title === 'string' && typeof record.policy_version === 'string'
    && ['APPROVED', 'BLOCKED', 'REVIEW'].includes(record.status ?? '')
    && Boolean(record.file_hashes && record.findings && Array.isArray(record.reasons));
}

async function finalizedRead(address: Hex, functionName: string, args: CalldataEncodable[] = []) {
  return readClient.readContract({ address, functionName, args, transactionHashVariant: TransactionHashVariant.LATEST_FINAL });
}

export async function verifyRegistry(deployment: Publication, policy: Policy): Promise<Registry> {
  const { contractAddress, sourceSha256, chainId } = deployment;
  if (!isAddress(contractAddress) || !isDigest(sourceSha256) || chainId !== CHAIN_ID) {
    throw new Error('A verified Studionet registry address has not been configured.');
  }
  const [code, raw, network] = await Promise.all([
    readClient.getContractCode(contractAddress), finalizedRead(contractAddress, 'get_config'),
    readClient.request({ method: 'eth_chainId' }),
  ]);
  if (Number(network) !== CHAIN_ID || !code || await sha256(code) !== sourceSha256
    || await sha256(contractSource) !== sourceSha256) {
    throw new Error('The deployed source or network does not match this AtlasPact release.');
  }
  const registry = raw as Partial<Registry>;
  if (!validRepository(registry.repository) || !isAddress(registry.maintainer)
    || registry.policy_version !== policy.version || registry.policy_digest !== policy.digest) {
    throw new Error('The registry does not match the expected repository and screening policy.');
  }
  return registry as Registry;
}

export async function listReleases(address: Hex): Promise<Release[]> {
  const value = await finalizedRead(address, 'list_releases', [0, 12]);
  if (!Array.isArray(value) || !value.every(isRelease)) throw new Error('The registry returned an unrecognized state.');
  return value;
}

export async function readRelease(address: Hex, id: string): Promise<Release | null> {
  if (!isDigest(id)) throw new Error('Invalid release identifier.');
  const raw = await finalizedRead(address, 'get_release', [id]);
  if (raw && typeof raw === 'object' && !Object.keys(raw).length) return null;
  if (!isRelease(raw) || raw.id !== id) throw new Error('The registry returned a different release.');
  return raw;
}

export async function manifestHash(repository: string, commit: string, artifact: string) {
  if (!validArtifact(artifact)) throw new Error('Use a supported dataset path.');
  const path = artifact.replace(/dataset\.geojson$/, 'release-manifest.json');
  const response = await fetch(pinnedFile(repository, commit, path, true), {
    redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { Accept: 'application/octet-stream' },
  });
  if (!response.ok || !response.body) throw new Error('The commit-pinned manifest could not be retrieved.');
  const reader = response.body.getReader();
  const bytes = new Uint8Array(4096);
  let length = 0;
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      if (length + chunk.value.length > bytes.length) throw new Error('The manifest exceeds 4 KB.');
      bytes.set(chunk.value, length);
      length += chunk.value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (!length) throw new Error('The manifest is empty.');
  return sha256(bytes.buffer.slice(0, length));
}

export function releaseTransaction(address: Hex, input: ReleaseInput): SubmitInput {
  const error = inputError(input);
  if (error) throw new Error(error);
  return { kind: 'write', address, method: 'submit_release', args: [input.commit, input.artifact, input.manifest] };
}

export async function measureRelease(address: Hex, input: ReleaseInput, account: Hex): Promise<FeeSuggestions> {
  const client = createClient({ chain: studionet, account });
  const estimate = await client.estimateTransactionFeesForWrite({
    address, functionName: 'submit_release', args: [input.commit, input.artifact, input.manifest],
  });
  const distribution = estimate.distribution;
  return {
    chainId: CHAIN_ID,
    network: 'studionet',
    methods: {
      submit_release: {
        leaderTimeunitsAllocation: distribution.leaderTimeunitsAllocation,
        validatorTimeunitsAllocation: distribution.validatorTimeunitsAllocation,
        executionBudgetPerRound: distribution.executionBudgetPerRound,
        totalMessageFees: distribution.totalMessageFees,
      },
    },
  };
}

export function quoteFingerprint(quote: PolicyQuote) {
  return JSON.stringify([quote.distribution, quote.feeValue, quote.caps, quote.verification, quote.source],
    (_, value: unknown) => typeof value === 'bigint' ? value.toString() : value);
}

export async function receipt(hash: Hex) {
  if (!isTx(hash)) throw new Error('Invalid transaction identifier.');
  return readClient.getTransaction({ hash });
}

export const CHAIN_ID = 61999;
export const RPC_URL = 'https://studio.genlayer.com/api';
export const EXPLORER = 'https://explorer-studio.genlayer.com';
export const QUOTE_LIFETIME_MS = 60_000;

export type Hex = `0x${string}`;
export type Status = 'APPROVED' | 'BLOCKED' | 'REVIEW';
export type Finding = { value: string; file: string; line: number; passage: string };
export type Release = {
  id: string;
  repository: string;
  commit: string;
  artifact: string;
  title: string;
  fixture: boolean;
  file_hashes: Record<string, string | null>;
  evidence_digest: string;
  missing: string[];
  dataset_valid: boolean;
  findings: Record<string, Finding>;
  policy_version: string;
  policy_digest: string;
  status: Status;
  reasons: string[];
};
export type Scenario = {
  slug: string;
  title: string;
  fixture: boolean;
  expected: Status;
  description: string;
  commit: string;
  artifact: string;
  evidence_digest: string;
  manifest_sha256: string;
  file_hashes: Record<string, string>;
  snapshot: string;
  documents: Record<string, string>;
};
export type Policy = { version: string; digest: string; text: string };
export type Registry = { repository: string; maintainer: Hex; policy_version: string; policy_digest: string };
export type VerificationRecord = { release: Release; tx: Hex; receipt: string; capturedAt: string; snapshot?: string };
export type Publication = {
  chainId: number;
  contractAddress: Hex | null;
  sourceSha256: string | null;
  deploymentTx: Hex | null;
  sourceRepository: string | null;
  records: VerificationRecord[];
};
export type ReleaseInput = { commit: string; artifact: string; manifest: string };
export type WalletContext = { account: Hex; chain: number };
export interface WalletProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, handler: () => void): void;
  removeListener?(event: string, handler: () => void): void;
}

export const EMPTY_INPUT: ReleaseInput = { commit: '', artifact: '', manifest: '' };

export function isAddress(value: unknown): value is Hex {
  return typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value) && !/^0x0{40}$/.test(value);
}

export function isTx(value: unknown): value is Hex & { length: 66 } {
  return typeof value === 'string' && /^0x[0-9a-fA-F]{64}$/.test(value);
}

export function validRepository(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?\/atlaspact-genlayer$/.test(value);
}

export function validCommit(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && !/^0{40}$/.test(value);
}

export function validArtifact(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 76
    && /^fixtures\/[a-z0-9]+(?:-[a-z0-9]+){0,5}\/dataset\.geojson$/.test(value);
}

export function isDigest(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

export function inputError(input: ReleaseInput): string | null {
  if (!validCommit(input.commit)) return 'Enter the complete 40-character lowercase Git commit.';
  if (!validArtifact(input.artifact)) return 'Use fixtures/<release-name>/dataset.geojson.';
  if (!isDigest(input.manifest)) return 'Enter the 64-character SHA-256 of release-manifest.json.';
  return null;
}

export async function sha256(value: string | ArrayBuffer): Promise<string> {
  const input = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  const bytes = await crypto.subtle.digest('SHA-256', input);
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function releaseId(repository: string, commit: string, artifact: string) {
  if (!validRepository(repository) || !validCommit(commit) || !validArtifact(artifact)) {
    throw new Error('Invalid release identity.');
  }
  return sha256(`atlaspact:release:v1\n${repository}\n${commit}\n${artifact}\n`);
}

export function evidenceDigest(hashes: Record<string, string | null>) {
  const entries = Object.keys(hashes).sort().map((key) => {
    const digest = hashes[key];
    if (!/^fixtures\/[a-z0-9-]+\/(?:dataset\.geojson|release-manifest\.json|license\.md|attribution\.md|provenance\.md)$/.test(key)
      || (digest !== null && !isDigest(digest))) {
      throw new Error('Invalid evidence map.');
    }
    return `${key}\t${digest ?? '-'}\n`;
  });
  return sha256('atlaspact:evidence:v1\n' + entries.join(''));
}

export function pinnedFile(repository: string, commit: string, path: string, raw = false) {
  if (!validRepository(repository) || !validCommit(commit)
    || !/^fixtures\/[a-z0-9-]+\/(?:dataset\.geojson|release-manifest\.json|license\.md|attribution\.md|provenance\.md)$/.test(path)) {
    throw new Error('Invalid pinned file path.');
  }
  return raw
    ? `https://raw.githubusercontent.com/${repository}/${commit}/${path}`
    : `https://github.com/${repository}/blob/${commit}/${path}`;
}

export async function walletContext(provider: WalletProvider): Promise<WalletContext | null> {
  const [rawAccounts, rawChain] = await Promise.all([
    provider.request({ method: 'eth_accounts' }),
    provider.request({ method: 'eth_chainId' }),
  ]);
  const account = Array.isArray(rawAccounts) ? rawAccounts[0] : null;
  const chain = typeof rawChain === 'string' && /^0x[0-9a-f]+$/i.test(rawChain) ? Number(rawChain) : NaN;
  if (!isAddress(account) || !Number.isSafeInteger(chain)) return null;
  return { account, chain };
}

export function sameWallet(a: WalletContext | null, b: WalletContext | null) {
  return Boolean(a && b && a.chain === b.chain && a.account.toLowerCase() === b.account.toLowerCase());
}

export function quoteKey(wallet: WalletContext, contract: string, input: ReleaseInput) {
  return JSON.stringify([wallet.account.toLowerCase(), wallet.chain, contract.toLowerCase(),
    input.commit, input.artifact, input.manifest]);
}

export function quoteIsCurrent(issuedKey: string, currentKey: string, issuedAt: number, now = Date.now()) {
  return issuedKey === currentKey && now >= issuedAt && now - issuedAt < QUOTE_LIFETIME_MS;
}

export function finalizedSuccess(status?: string, execution?: string) {
  return status === 'FINALIZED' && execution === 'FINISHED_WITH_RETURN';
}

export function compact(value: string, start = 9, end = 5) {
  return value.length <= start + end + 1 ? value : value.slice(0, start) + '…' + value.slice(-end);
}

export function explainError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  const message = error instanceof Error ? error.message : String(error);
  if (code === 4001 || /reject|denied by user/i.test(message)) return 'The wallet request was declined. Open fee review to try again.';
  if (/insufficient funds/i.test(message)) return 'The wallet reported insufficient test GEN. Check the Studionet account before retrying.';
  if (/fetch|timeout|network error|429/i.test(message)) return 'Studionet or GitHub did not respond. Retry when the service is available.';
  return message.slice(0, 350);
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error('Verification data could not be loaded.');
  return response.json() as Promise<T>;
}

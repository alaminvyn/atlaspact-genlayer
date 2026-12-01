import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createTransactionKit } from '@genlayer/transaction-kit';
import type { FeeSuggestions, PolicyQuote, SubmitInput, TrackedStatus, TransactionKit } from '@genlayer/transaction-kit';
import { CapsShield, FeeReceipt, VerifyBadge } from '@genlayer/transaction-kit-react';
import '@genlayer/transaction-kit-react/styles.css';
import { studionet } from 'genlayer-js/chains';

import {
  contractSource, manifestHash, measureRelease, quoteFingerprint, readRelease, receipt,
  releaseTransaction, verifyRegistry,
} from './chain';
import {
  CHAIN_ID, EMPTY_INPUT, EXPLORER, RPC_URL, compact, explainError, finalizedSuccess, inputError,
  isAddress, isTx, quoteIsCurrent, quoteKey, releaseId, sameWallet, sha256, validRepository,
  walletContext,
} from './domain';
import type { Hex, Policy, Publication, ReleaseInput, Scenario, WalletContext, WalletProvider } from './domain';

type Props = { publication: Publication; policy: Policy; scenarios: Scenario[]; setup?: boolean };
type Review = {
  wallet: WalletContext;
  key: string;
  issued: number;
  tx: SubmitInput;
  kit: TransactionKit;
  quote: PolicyQuote;
  releaseId: string | null;
};
type Pending = { hash: Hex; releaseId: string | null; address: Hex | null };
const PENDING_KEY = 'atlaspact:pending:v1';

function remembered(): Pending | null {
  try {
    const item = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null') as Pending | null;
    return item && isTx(item.hash) ? item : null;
  } catch {
    return null;
  }
}

function remember(item: Pending | null) {
  try {
    if (item) sessionStorage.setItem(PENDING_KEY, JSON.stringify(item));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Tracking still works for the current page if storage is disabled.
  }
}

function walletProvider(): WalletProvider | null {
  const provider = (window as Window & { ethereum?: WalletProvider }).ethereum;
  return provider && typeof provider.request === 'function' ? provider : null;
}

export function Maintainer({ publication, policy, scenarios, setup = false }: Props) {
  const provider = walletProvider();
  const [wallet, setWallet] = useState<WalletContext | null>(null);
  const [input, setInput] = useState<ReleaseInput>(EMPTY_INPUT);
  const [repository, setRepository] = useState(publication.sourceRepository ?? '');
  const [review, setReview] = useState<Review | null>(null);
  const [pending, setPending] = useState<Pending | null>(remembered);
  const [progress, setProgress] = useState<TrackedStatus | null>(null);
  const [phase, setPhase] = useState('');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{ title: string; link?: string; source?: string; totalFees?: string } | null>(null);
  const busy = useRef(false);
  const walletRevision = useRef(0);

  useEffect(() => {
    if (!provider) return;
    let active = true;
    function changed() {
      walletRevision.current += 1;
      setReview(null);
      if (provider) void walletContext(provider).then((value) => {
        if (active) setWallet(value);
      }).catch(() => {
        if (active) setWallet(null);
      });
    }
    changed();
    provider.on?.('accountsChanged', changed);
    provider.on?.('chainChanged', changed);
    return () => {
      active = false;
      provider.removeListener?.('accountsChanged', changed);
      provider.removeListener?.('chainChanged', changed);
    };
  }, [provider]);

  async function locked(label: string, task: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setError('');
    setPhase(label);
    try { await task(); }
    catch (failure) { setError(explainError(failure)); }
    finally { busy.current = false; setPhase(''); }
  }

  async function connect() {
    await locked('Connecting wallet', async () => {
      if (!provider) throw new Error('Open AtlasPact with a browser wallet that supports Studionet.');
      await provider.request({ method: 'eth_requestAccounts' });
      setWallet(await walletContext(provider));
    });
  }

  async function switchNetwork() {
    await locked('Opening wallet network settings', async () => {
      if (!provider) return;
      const chainId = '0xf22f';
      try {
        await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
      } catch (failure) {
        if (typeof failure !== 'object' || failure === null || !('code' in failure) || failure.code !== 4902) throw failure;
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId, chainName: 'GenLayer Studionet', rpcUrls: [RPC_URL],
            blockExplorerUrls: [EXPLORER], nativeCurrency: { name: 'GEN', symbol: 'GEN', decimals: 18 },
          }],
        });
      }
      setWallet(await walletContext(provider));
      setReview(null);
    });
  }

  function change(next: ReleaseInput) {
    setInput(next);
    setReview(null);
    setError('');
  }

  function keyFor(selected: WalletContext, tx: SubmitInput) {
    return tx.kind === 'deploy'
      ? JSON.stringify([selected.account.toLowerCase(), selected.chain, repository])
      : quoteKey(selected, tx.address, input);
  }

  async function assertWallet(expected: WalletContext) {
    if (!provider || expected.chain !== CHAIN_ID || !sameWallet(expected, await walletContext(provider))) {
      throw new Error('The selected wallet or network changed. Connect the maintainer on Studionet and request a new quote.');
    }
  }

  async function prepare(event: FormEvent) {
    event.preventDefault();
    await locked('Checking release and fees', async () => {
      setConfirmed(null);
      setReview(null);
      if (!wallet || !provider) throw new Error('Connect your wallet first.');
      await assertWallet(wallet);
      const revision = walletRevision.current;
      let tx: SubmitInput;
      let releaseKey: string | null = null;
      let suggestions: FeeSuggestions | undefined;
      if (setup) {
        if (!validRepository(repository)) throw new Error('Use the lowercase GitHub owner and atlaspact-genlayer repository name.');
        if (publication.contractAddress) throw new Error('The verified deployment is already configured.');
        tx = { kind: 'deploy', code: contractSource, args: [repository, wallet.account] };
      } else {
        const failure = inputError(input);
        if (failure) throw new Error(failure);
        const config = await verifyRegistry(publication, policy);
        if (wallet.account.toLowerCase() !== config.maintainer.toLowerCase()) throw new Error('This wallet is not the registered maintainer.');
        const address = publication.contractAddress!;
        releaseKey = await releaseId(config.repository, input.commit, input.artifact);
        if (await readRelease(address, releaseKey)) throw new Error('This exact release already has a finalized decision.');
        if (await manifestHash(config.repository, input.commit, input.artifact) !== input.manifest) {
          throw new Error('The supplied SHA-256 does not match the commit-pinned manifest.');
        }
        suggestions = await measureRelease(address, input, wallet.account);
        tx = releaseTransaction(address, input);
      }
      const kit = createTransactionKit({ chain: studionet, provider, account: wallet.account, suggestions });
      const quote = await kit.estimate({ preset: 'standard' }, tx);
      if (quote.verification.status !== 'verified') throw new Error('The current Studio fee policy could not be verified.');
      if (!setup && quote.source !== 'developer') throw new Error('The measured release budget could not be applied. No signature was requested.');
      await assertWallet(wallet);
      if (walletRevision.current !== revision) throw new Error('Wallet changed while preparing the fee review.');
      setReview({ wallet, key: keyFor(wallet, tx), issued: Date.now(), tx, kit, quote, releaseId: releaseKey });
    });
  }

  async function follow(item: Pending, kit: TransactionKit) {
    const final = await kit.track(item.hash, setProgress, { until: 'finalized' });
    const transaction = await receipt(item.hash);
    if (!finalizedSuccess(transaction.statusName, transaction.txExecutionResultName) || !final.successful) {
      if (final.phase === 'finalized') {
        setPending(null);
        remember(null);
      }
      throw new Error(`Studionet returned ${transaction.statusName ?? 'unknown'} / ${transaction.txExecutionResultName ?? 'unknown'}. Release state was not confirmed.`);
    }
    if (item.releaseId && item.address) {
      const record = await readRelease(item.address, item.releaseId);
      if (!record) throw new Error('The receipt succeeded but finalized release state is temporarily unavailable. Resume tracking.');
      setConfirmed({ title: `Release finalized · ${record.status}`, link: `/release/${record.id}` });
    } else {
      const address = final.contractAddress ?? transaction.to_address;
      if (!isAddress(address)) throw new Error('Studio did not return a deployed contract address.');
      setConfirmed({ title: 'Registry deployed', link: `${EXPLORER}/address/${address}`, source: await sha256(contractSource) });
    }
    setPending(null);
    remember(null);
  }

  async function sign() {
    const selected = review;
    if (!selected || pending) return;
    await locked('Rechecking fee and wallet', async () => {
      // Consume the review once. A rejection or transport error requires another review.
      setReview(null);
      await assertWallet(selected.wallet);
      const revision = walletRevision.current;
      if (!quoteIsCurrent(selected.key, keyFor(selected.wallet, selected.tx), selected.issued)) {
        throw new Error('The fee review expired or the release inputs changed. Request a fresh quote.');
      }
      if (selected.tx.kind === 'write' && selected.releaseId) {
        const registry = await verifyRegistry(publication, policy);
        if (registry.maintainer.toLowerCase() !== selected.wallet.account.toLowerCase()) throw new Error('Maintainer authorization changed.');
        if (await readRelease(selected.tx.address, selected.releaseId)) throw new Error('The release already has a finalized decision.');
      }
      const fresh = await selected.kit.estimate({ preset: 'standard' }, selected.tx);
      await assertWallet(selected.wallet);
      if (walletRevision.current !== revision || fresh.verification.status !== 'verified'
        || quoteFingerprint(fresh) !== quoteFingerprint(selected.quote)
        || !quoteIsCurrent(selected.key, keyFor(selected.wallet, selected.tx), selected.issued)) {
        throw new Error('The fee policy or wallet context changed. Review a fresh fee before signing.');
      }
      setPhase('Waiting for wallet confirmation');
      const result = await selected.kit.submit(fresh, selected.tx);
      if (!isTx(result.genlayerTxId)) throw new Error('The wallet did not return a valid GenLayer transaction ID.');
      const item = {
        hash: result.genlayerTxId, releaseId: selected.releaseId,
        address: selected.tx.kind === 'write' ? selected.tx.address : null,
      };
      setPending(item);
      remember(item);
      setPhase('Tracking consensus and finalization');
      await follow(item, selected.kit);
    });
  }

  async function resume() {
    const item = pending;
    if (!item) return;
    await locked('Tracking consensus and finalization', async () => {
      const readOnlyProvider = {
        async request({ method }: { method: string }) { throw new Error(`Unexpected wallet request while tracking: ${method}`); },
      };
      await follow(item, createTransactionKit({ chain: studionet, provider: readOnlyProvider }));
    });
  }

  const applicable = setup ? !publication.contractAddress : Boolean(publication.contractAddress);
  const frozen = Boolean(phase || pending);
  return (
    <div className="maintainer-grid">
      <section className="panel form-panel">
        <div className="section-kicker">{setup ? 'Registry configuration' : 'Release submission'}</div>
        <h2>{setup ? 'Register the repository' : 'Assemble the release'}</h2>
        <p>{setup
          ? 'The connected account becomes the sole maintainer of this repository on the hosted simulator.'
          : 'Use the full commit and the manifest digest. The contract retrieves the corresponding public evidence.'}</p>
        {!applicable && <div className="notice">
          {setup ? 'A registry is already configured.' : 'Submission opens when a verified Studionet registry address is configured.'}
        </div>}
        <div className="wallet-box">
          <div>
            <span className="key-label">Maintainer wallet</span>
            <strong>{wallet ? compact(wallet.account, 11, 7) : 'Disconnected'}</strong>
          </div>
          {wallet
            ? wallet.chain === CHAIN_ID ? <span className="badge approved">Studionet</span>
              : <button className="button secondary small" onClick={switchNetwork} disabled={frozen}>Switch network</button>
            : <button className="button secondary small" onClick={connect} disabled={frozen}>Connect wallet</button>}
        </div>
        <form onSubmit={prepare} className="form">
          {setup ? <label>GitHub repository
            <input disabled={frozen} value={repository} onChange={(event) => { setRepository(event.target.value); setReview(null); }}
              placeholder="owner/atlaspact-genlayer" autoComplete="off" spellCheck={false} />
          </label> : <>
            <label>Scenario
              <select disabled={frozen} value="" onChange={(event) => {
                const item = scenarios.find((candidate) => candidate.slug === event.target.value);
                if (item) change({ commit: item.commit, artifact: item.artifact, manifest: item.manifest_sha256 });
              }}>
                <option value="">Load a demonstration release</option>
                {scenarios.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
              </select>
            </label>
            <label>Git commit <input disabled={frozen} value={input.commit}
              onChange={(event) => change({ ...input, commit: event.target.value.trim() })}
              placeholder="40 lowercase hexadecimal characters" maxLength={40} autoComplete="off" spellCheck={false} /></label>
            <label>Dataset path <input disabled={frozen} value={input.artifact}
              onChange={(event) => change({ ...input, artifact: event.target.value.trim() })}
              placeholder="fixtures/release-name/dataset.geojson" maxLength={76} autoComplete="off" spellCheck={false} /></label>
            <label>Manifest SHA-256 <input disabled={frozen} value={input.manifest}
              onChange={(event) => change({ ...input, manifest: event.target.value.trim() })}
              placeholder="64 lowercase hexadecimal characters" maxLength={64} autoComplete="off" spellCheck={false} /></label>
          </>}
          <button className="button primary" disabled={!applicable || frozen || wallet?.chain !== CHAIN_ID}>Review fees</button>
        </form>
      </section>
      <section className="panel transaction-panel" aria-live="polite">
        <div className="section-kicker">Transaction desk</div>
        <h2>Review &amp; confirm</h2>
        {!review && <p>Inspect the fee deposit and budget before your wallet asks you to sign.</p>}
        {review && <div className="fee-review">
          <span className="key-label">{setup ? 'Network deployment preset' : 'Budget measured by Studio simulation'}</span>
          <FeeReceipt quote={review.quote} />
          <CapsShield quote={review.quote} />
          <VerifyBadge status={review.quote.verification.status} feeConfigHash={review.quote.verification.expectedHash} />
          <p>The quote is valid for up to 60 seconds. Unused protocol budget is refunded after finalization.</p>
          <button type="button" className="button primary" onClick={sign}>Confirm and open wallet</button>
        </div>}
        {phase && <div className="notice" role="status">{phase}…</div>}
        {(pending || progress || confirmed) && <ol className="timeline">
          <li><strong>Wallet confirmation</strong><span>{pending || progress || confirmed ? 'Transaction submitted' : 'Waiting'}</span></li>
          <li><strong>Consensus</strong><span>{progress?.statusName ?? 'Waiting for RPC'}</span></li>
          <li><strong>Execution and state</strong><span>{confirmed?.title ?? progress?.executionResultName ?? 'Pending verification'}</span></li>
        </ol>}
        {(pending?.hash ?? progress?.genlayerTxId) && <a href={`${EXPLORER}/tx/${pending?.hash ?? progress?.genlayerTxId}`}
          target="_blank" rel="noreferrer" className="text-link">Inspect transaction</a>}
        {pending && !phase && <button className="button secondary" type="button" onClick={resume}>Resume tracking</button>}
        {confirmed?.link && <a className="button secondary" href={confirmed.link}>Open finalized record</a>}
        {confirmed?.source && <p className="digest">Deployed source SHA-256<br />{confirmed.source}</p>}
        {error && <div className="notice error" role="alert">{error}</div>}
        <p className="fineprint">Hosted Studionet uses simulated GEN. State can reset.</p>
      </section>
    </div>
  );
}

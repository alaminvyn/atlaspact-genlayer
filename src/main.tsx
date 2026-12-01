import { lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles.css';

import { EXPLORER, compact, evidenceDigest, fetchJson, isDigest, pinnedFile, sha256 } from './domain';
import type { Policy, Publication, Release, Scenario, Status, VerificationRecord } from './domain';
const Maintainer = lazy(async () => ({ default: (await import('./maintainer')).Maintainer }));

type AppData = { publication: Publication; scenarios: Scenario[]; policy: Policy };
type LiveState = 'loading' | 'unconfigured' | 'available' | 'unavailable';

const reasonText: Record<string, string> = {
  OSM_DERIVATIVE_CONFIRMED: 'The release evidence supports OpenStreetMap-derived database provenance.',
  ODBL_NOTICE_PRESENT: 'The dataset has an artifact-specific ODbL 1.0 notice.',
  ATTRIBUTION_PRESENT: 'The release credits OpenStreetMap and links to its licensing information.',
  DERIVATIVE_AVAILABLE: 'The manifest makes the checked-in machine-readable derivative available.',
  REDISTRIBUTION_RESTRICTED: 'The dataset terms explicitly restrict redistribution of the documented OSM derivative.',
  PROVENANCE_CONFLICT: 'The provenance notes and manifest materially disagree.',
  PROVENANCE_INSUFFICIENT: 'The source evidence is insufficient to establish provenance.',
  ODBL_SCOPE_UNCERTAIN: 'The evidence does not establish that this release falls within the screening scope.',
  EVIDENCE_DECLARED_MISSING: 'The manifest identifies required evidence as missing.',
  DATASET_OUTSIDE_SUPPORTED_FORMAT: 'The artifact does not fit the supported machine-readable release format.',
};

const findingNames: Record<string, string> = {
  scope: 'ODbL applicability', license: 'Dataset license', attribution: 'Attribution',
  access: 'Derivative access', provenance: 'Provenance',
};

const nav = [
  ['/', 'Overview'], ['/registry', 'Registry'], ['/review', 'Reviewer guide'],
] as const;

function Glyph({ name }: { name: 'stack' | 'agreement' | 'pin' | 'download' | 'compass' | 'book' | 'wave' }) {
  const paths = {
    stack: 'M3 8 12 3l9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5',
    agreement: 'M3 7h12m-12 10h18M17 4l3 3-3 3M7 14l-3 3 3 3',
    pin: 'M12 22s6-6 6-12a6 6 0 1 0-12 0c0 6 6 12 6 12Z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    download: 'M12 4v12m-4-4 4 4 4-4M4 16v4h16v-4',
    compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-3-7 2-5 5-2-2 5-5 2Z',
    book: 'M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h12M8 8h7',
    wave: 'M2 12h5l3-7 4 14 3-7h5',
  };
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Badge({ status, expected = false }: { status: Status; expected?: boolean }) {
  return <span className={`badge ${status.toLowerCase()}`}><span className="status-dot" />
    {expected ? 'Expected ' : ''}{status.toLowerCase()}</span>;
}

function Header({ path }: { path: string }) {
  return <>
    <a className="skip" href="#content">Skip to content</a>
    <header className="header">
      <div className="shell header-inner">
        <a className="wordmark" href="/" aria-label="AtlasPact overview">
          <img src="/brand/logo.svg" alt="" width="43" height="43" /><span>AtlasPact</span>
        </a>
        <nav aria-label="Primary">
          {nav.map(([href, label]) => <a key={href} href={href}
            aria-current={href === path || (href === '/registry' && path.startsWith('/release/'))
              || (href === '/review' && path.startsWith('/scenario/')) ? 'page' : undefined}>{label}</a>)}
        </nav>
        <a className="button primary header-action" href="/submit" aria-current={path === '/submit' ? 'page' : undefined}>Submit release</a>
      </div>
    </header>
  </>;
}

function Footer({ publication }: { publication: Publication | undefined }) {
  return <footer className="footer">
    <div className="shell footer-inner">
      <a className="wordmark" href="/"><img src="/brand/logo.svg" alt="" width="35" height="35" />AtlasPact</a>
      <p>Evidence-based release screening. Hosted Studionet · chain 61999.</p>
      <div><a href="/policy">Screening policy</a>{publication?.sourceRepository && <a href={`https://github.com/${publication.sourceRepository}`}>Source</a>}</div>
    </div>
  </footer>;
}

function PageHead({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return <div className="page-head">
    <div className="section-kicker">{kicker}</div>
    <h1>{title}</h1>
    <p>{children}</p>
  </div>;
}

function ArchiveState({ state }: { state: LiveState }) {
  const labels = {
    loading: 'Checking live registry',
    unconfigured: 'Studio registry awaiting deployment',
    unavailable: 'Live registry unavailable',
    available: 'Live finalized registry',
  };
  return <span className={`source-pill ${state === 'available' ? 'online' : ''}`}><span className="status-dot" />{labels[state]}</span>;
}

function CaseCards({ cases, records, archive }: { cases: Scenario[]; records: Release[]; archive: VerificationRecord[] }) {
  return <div className="case-grid">
    {cases.map((item, index) => {
      const live = records.find((record) => record.commit === item.commit && record.artifact === item.artifact
        && record.evidence_digest === item.evidence_digest);
      const saved = archive.find(({ release }) => release.commit === item.commit && release.artifact === item.artifact
        && release.evidence_digest === item.evidence_digest);
      const result = live ?? saved?.release;
      return <a className="case-card" href={`/scenario/${item.slug}`} key={item.slug}>
        <div className="card-top">
          <span className={`case-icon case-${index % 3}`}><Glyph name={(['pin', 'stack', 'wave'] as const)[index % 3]} /></span>
          <Badge status={result?.status ?? item.expected} expected={!result} />
        </div>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
        <div className="card-bottom"><span>{live ? 'Live finalized' : saved ? 'Archived verified' : item.fixture ? 'Controlled fixture' : 'Prepared evidence'}</span>
          <span className="mono">{item.commit ? item.commit.slice(0, 7) : 'Uncommitted'}</span></div>
      </a>;
    })}
  </div>;
}

function Overview({ data, records, state }: { data?: AppData; records: Release[]; state: LiveState }) {
  return <>
    <section className="shell hero">
      <div className="hero-copy">
        <div className="section-kicker"><span className="short-rule" /> Open data release governance</div>
        <h1>Publish with<br /><em>evidence.</em></h1>
        <p>AtlasPact screens OpenStreetMap-derived releases against a versioned ODbL rubric and binds each decision to an exact Git commit.</p>
        <div className="actions"><a className="button primary" href="/registry">Explore registry</a>
          <a className="button secondary" href="/review">Inspect the evidence</a></div>
      </div>
      <figure className="terrain" aria-label="Stylized contours centered on the Berlin reference point">
        <img src="/brand/terrain.svg" alt="" />
        <div className="terrain-top">
          <span><Glyph name="compass" /> Berlin reference point</span><span className="mono">52.5174° N<br />13.3951° E</span>
        </div>
        <figcaption>
          <div><span>DATA SOURCE</span><strong>OpenStreetMap</strong></div>
          <div><span>REFERENCE</span><strong className="mono">240109189 · v183</strong></div>
        </figcaption>
      </figure>
    </section>
    <section className="overview-steps">
      <div className="shell step-grid">
        <div><span className="step-icon"><Glyph name="stack" /></span><div><strong>Pin the evidence</strong><p>Use an exact commit and file hashes.</p></div></div>
        <div><span className="step-icon"><Glyph name="agreement" /></span><div><strong>Evaluate independently</strong><p>GenLayer compares material findings.</p></div></div>
        <div><span className="step-icon"><Glyph name="pin" /></span><div><strong>Verify the decision</strong><p>Read finalized records without a wallet.</p></div></div>
      </div>
    </section>
    <section className="shell overview-cases">
      <div className="section-head"><div><div className="section-kicker">Verification desk</div><h2>Three release cases</h2></div><ArchiveState state={state} /></div>
      <CaseCards cases={data?.scenarios ?? []} records={records} archive={data?.publication.records ?? []} />
      <div className="note-line"><Glyph name="book" /><p>AtlasPact records a limited screening result. The registry does not control external publication or certify legal compliance.</p>
        <a className="text-link" href="/policy">Read the policy</a></div>
    </section>
  </>;
}

function RegistryPage({ state, data, records, retry }: { state: LiveState; data: AppData; records: Release[]; retry: () => void }) {
  const archived = data.publication.records.filter(({ release }) =>
    !records.some((live) => live.id === release.id && live.evidence_digest === release.evidence_digest));
  return <div className="shell inner">
    <PageHead kicker="Release ledger" title="Release registry">Look up committed evidence and the decision GenLayer recorded for that release.</PageHead>
    <section className="panel registry-panel">
      <div className="section-head"><div><h2>Finalized records</h2><p>Hosted Studionet chain 61999</p></div><ArchiveState state={state} /></div>
      {state === 'unavailable' && <div className="notice error">The current Studio state could not be confirmed. <button type="button" className="button small secondary" onClick={retry}>Retry live read</button></div>}
      {state === 'loading' && <p role="status" className="empty">Reading committed releases…</p>}
      {state !== 'loading' && records.length === 0 && <div className="empty">
        <Glyph name="stack" /><strong>No live records are available</strong><p>Prepared scenarios and any saved verification records are shown below.</p>
      </div>}
      {records.map((item) => <RecordRow item={item} key={item.id} label="Live finalized" />)}
    </section>
    {archived.length > 0 && <section className="panel registry-panel archived">
      <div className="section-head"><div><h2>Archived verification</h2><p>Captured from previously finalized Studio records.</p></div></div>
      {archived.map(({ release }) => <RecordRow item={release} key={release.id} label="Archived verified" />)}
    </section>}
    <section className="overview-cases compact-section"><div className="section-head"><div><div className="section-kicker">Evidence library</div><h2>Demonstration releases</h2></div></div>
      <CaseCards cases={data.scenarios} records={records} archive={data.publication.records} /></section>
  </div>;
}

function RecordRow({ item, label }: { item: Release; label: string }) {
  return <a className="record-row" href={`/release/${item.id}`}>
    <span className="record-icon"><Glyph name="pin" /></span>
    <div><strong>{item.title}</strong><span className="mono">{compact(item.commit)} · {item.artifact}</span></div>
    <span className="key-label">{label}</span><Badge status={item.status} />
  </a>;
}

function ReviewerPage({ data, records, state }: { data: AppData; records: Release[]; state: LiveState }) {
  return <div className="shell inner">
    <PageHead kicker="Wallet-free access" title="Reviewer guide">Follow a release from its original files to the registry decision. Each case is inspectable without a wallet.</PageHead>
    <div className="reviewer-guide panel"><h2>How to verify a case</h2>
      <ol>
        <li><strong>Open a release below.</strong> Check the exact commit and dataset path. The restricted and mixed-source examples use synthetic data with fictional claims.</li>
        <li><strong>Compare the evidence.</strong> Download the snapshot, inspect the license and provenance lines, and recompute the evidence digest.</li>
        <li><strong>Confirm the result.</strong> When a case has run, compare its receipt and finalized state. A prepared case shows its expected outcome and evidence provenance.</li>
      </ol>
    </div>
    <section className="overview-cases compact-section"><div className="section-head"><div><div className="section-kicker">Scenario index</div><h2>Evidence library</h2></div><ArchiveState state={state} /></div>
      <CaseCards cases={data.scenarios} records={records} archive={data.publication.records} /></section>
    <div className="notice"><strong>Environment disclosure</strong> Hosted Studionet runs real model calls through simulated consensus. Its state may reset. Captured records are labeled as archived when a current registry read is unavailable.</div>
  </div>;
}

function HashField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setCopied(true); }
    catch { setCopied(false); }
  }
  return <div className="hash-field">
    <div><span className="key-label">{label}</span><code>{value}</code></div>
    <button className="button small secondary" type="button" onClick={copy} aria-label={`Copy ${label}`}>{copied ? 'Copied' : 'Copy'}</button>
  </div>;
}

function EvidencePanel({ release, scenario, publication }: { release?: Release; scenario?: Scenario; publication: Publication }) {
  const [check, setCheck] = useState('');
  const data = release ?? scenario;
  if (!data) return null;
  const snapshot = scenario?.snapshot;
  const repository = release?.repository ?? publication.sourceRepository;
  const hashes = data.file_hashes;
  async function recompute() {
    if (!data) return;
    setCheck('Checking snapshot…');
    try {
      if (scenario) {
        const checks = await Promise.all(Object.entries(scenario.documents).map(async ([path, body]) => await sha256(body) === hashes[path]));
        if (checks.length !== Object.keys(hashes).length || checks.some((matched) => !matched)) {
          throw new Error('The prepared snapshot does not match the file hash map.');
        }
      }
      const computed = await evidenceDigest(hashes);
      if (computed !== data.evidence_digest) throw new Error('The digest differs from the recorded digest.');
      setCheck(scenario ? 'Snapshot bytes, file hashes and evidence digest match.' : 'The recorded file hashes reproduce the evidence digest.');
    } catch (failure) { setCheck(failure instanceof Error ? failure.message : 'Digest verification failed.'); }
  }
  return <section className="panel evidence-panel">
    <div className="section-head"><div><div className="section-kicker">Commit-pinned inputs</div><h2>Evidence files</h2></div>
      {snapshot && <a className="button secondary small" href={snapshot} download><Glyph name="download" /> Snapshot ZIP</a>}</div>
    <HashField label="Evidence digest" value={data.evidence_digest} />
    <div className="evidence-files">
      {Object.entries(hashes).sort(([first], [second]) => first.localeCompare(second)).map(([path, digest]) => {
        const body = scenario?.documents[path];
        let link = '';
        if (repository && data.commit && digest) link = pinnedFile(repository, data.commit, path);
        return <details key={path}>
          <summary><span><strong>{path.split('/').at(-1)}</strong><code>{digest ?? 'Declared missing'}</code></span></summary>
          <div className="file-content">
            {link && <a href={link} className="text-link" target="_blank" rel="noreferrer">Open pinned GitHub file</a>}
            {body && <pre>{body}</pre>}
            {!body && digest === null && <p>The manifest declares this evidence missing.</p>}
            {!body && digest && !link && <p>A saved copy of this file is unavailable.</p>}
          </div>
        </details>;
      })}
    </div>
    <button className="button secondary small" type="button" onClick={recompute}>Recompute evidence digest</button>
    <p role="status" className="digest-result">{check}</p>
  </section>;
}

function DecisionPanel({ release, scenario, archived, state }: { release?: Release; scenario?: Scenario; archived?: VerificationRecord; state: string }) {
  return <section className="panel decision-panel">
    <div className="section-kicker">{state}</div>
    <h2>Screening decision</h2>
    {release ? <>
      <Badge status={release.status} />
      <ul className="reason-list">{release.reasons.map((reason) => <li key={reason}>{reasonText[reason] ?? reason.toLowerCase().replaceAll('_', ' ')}</li>)}</ul>
      {Object.entries(release.findings).map(([key, finding]) => <div className="finding" key={key}>
        <div><strong>{findingNames[key] ?? key}</strong><span className="key-label">{finding.value.replaceAll('_', ' ')}</span></div>
        <blockquote>{finding.passage}<cite>{finding.file} · line {finding.line}</cite></blockquote>
      </div>)}
      {archived && <div className="receipt">
        <span className="key-label">Finalized transaction</span>
        <code>{archived.tx}</code>
        <div className="actions"><a className="button secondary small" href={`${EXPLORER}/tx/${archived.tx}`} target="_blank" rel="noreferrer">Studio explorer</a>
          <a className="button secondary small" href={archived.receipt}>Receipt JSON</a></div>
      </div>}
    </> : <>
      {scenario && <Badge status={scenario.expected} expected />}
      <p>This case has a prepared evidence snapshot. A finalized receipt and semantic findings will appear here when it completes on Studionet.</p>
    </>}
  </section>;
}

function DetailPage({ data, scenario, release, archived, live }: {
  data: AppData; scenario?: Scenario; release?: Release; archived?: VerificationRecord; live: boolean;
}) {
  const display = release ?? scenario;
  if (!display) return <Missing />;
  const state = release ? live ? 'Live finalized' : 'Archived verification' : 'Prepared scenario';
  const snapshot = scenario && (!release || (release.commit === scenario.commit && release.evidence_digest === scenario.evidence_digest))
    ? scenario : undefined;
  return <div className="shell inner">
    <PageHead kicker={state} title={display.title}>{scenario?.description ?? 'Inspect the evidence, policy, and finalized decision for this exact release.'}</PageHead>
    {display.fixture && <div className="notice">Controlled scenario using synthetic data and fictional release claims.</div>}
    <div className="detail-meta panel">
      <HashField label="Git commit" value={display.commit || 'Awaiting a fixture commit'} />
      <div className="meta-line"><span className="key-label">Artifact</span><code>{display.artifact}</code></div>
      <div className="meta-line"><span className="key-label">Policy</span><a href="/policy" className="text-link">{release?.policy_version ?? data.policy.version}</a></div>
      {(release?.repository ?? data.publication.sourceRepository) && <div className="meta-line"><span className="key-label">Repository</span><code>{release?.repository ?? data.publication.sourceRepository}</code></div>}
      {data.publication.contractAddress && <div className="meta-line"><span className="key-label">Registry</span>
        <a className="text-link" href={`${EXPLORER}/address/${data.publication.contractAddress}`}>Studio contract</a></div>}
    </div>
    <div className="detail-grid">
      <EvidencePanel release={release} scenario={snapshot} publication={data.publication} />
      <DecisionPanel release={release} scenario={scenario} archived={archived} state={state} />
    </div>
  </div>;
}

function PolicyPage({ policy }: { policy: Policy }) {
  return <div className="shell inner policy">
    <PageHead kicker="Versioned policy" title="Screening rubric">The contract applies a narrow OpenStreetMap database rubric to the evidence attached to each release.</PageHead>
    <section className="panel"><h2>{policy.version}</h2><HashField label="Policy SHA-256" value={policy.digest} />
      <pre className="policy-text">{policy.text}</pre>
      <div className="actions">
        <a className="text-link" href="https://www.openstreetmap.org/copyright">OpenStreetMap licensing</a>
        <a className="text-link" href="https://osmfoundation.org/wiki/Licence/Attribution_Guidelines">OSMF guidance</a>
        <a className="text-link" href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL legal text</a>
      </div>
    </section>
  </div>;
}

function Missing() {
  return <div className="shell inner"><PageHead kicker="Release desk" title="Record unavailable">Check the link or look for the release in the registry.</PageHead>
    <a className="button primary" href="/registry">Open registry</a></div>;
}

function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const [data, setData] = useState<AppData>();
  const [setupError, setSetupError] = useState(false);
  const [records, setRecords] = useState<Release[]>([]);
  const [live, setLive] = useState<LiveState>('loading');
  const [retryKey, setRetryKey] = useState(0);
  const detailId = path.startsWith('/release/') ? path.slice('/release/'.length) : '';

  useEffect(() => {
    let active = true;
    setSetupError(false);
    void Promise.all([
      fetchJson<Publication>('/verification/index.json'),
      fetchJson<Scenario[]>('/verification/scenarios.json'),
      fetchJson<Policy>('/verification/policy.json'),
    ]).then(([publication, scenarios, policy]) => {
      if (active) setData({ publication, scenarios, policy });
    }).catch(() => { if (active) setSetupError(true); });
    return () => { active = false; };
  }, [retryKey]);

  useEffect(() => {
    let active = true;
    if (!data) return;
    const address = data.publication.contractAddress;
    if (!address) { setLive('unconfigured'); return; }
    setLive('loading');
    void (async () => {
      try {
        const { verifyRegistry, listReleases, readRelease } = await import('./chain');
        await verifyRegistry(data.publication, data.policy);
        const [items, detail] = await Promise.all([
          listReleases(address),
          isDigest(detailId) ? readRelease(address, detailId) : Promise.resolve(null),
        ]);
        if (active) {
          setRecords(detail && !items.some((item) => item.id === detail.id) ? [detail, ...items] : items);
          setLive('available');
        }
      } catch { if (active) { setRecords([]); setLive('unavailable'); } }
    })();
    return () => { active = false; };
  }, [data, detailId]);

  const retry = () => setRetryKey((key) => key + 1);
  let content: ReactNode;
  if (path === '/') {
    content = <Overview data={data} records={records} state={live} />;
  } else if (setupError) {
    content = <div className="shell inner"><div className="notice error" role="alert">The verification files could not be loaded.
      <button className="button secondary small" onClick={retry}>Retry</button></div></div>;
  } else if (!data) {
    content = <div className="shell inner"><p role="status">Loading AtlasPact…</p></div>;
  } else if (path === '/registry') {
    content = <RegistryPage state={live} data={data} records={records} retry={retry} />;
  } else if (path === '/review') {
    content = <ReviewerPage data={data} records={records} state={live} />;
  } else if (path === '/policy') {
    content = <PolicyPage policy={data.policy} />;
  } else if (path === '/submit' || path === '/setup') {
    content = <div className="shell inner">
      <PageHead kicker="Maintainer workspace" title={path === '/setup' ? 'Registry setup' : 'Submit a release'}>
        {path === '/setup' ? 'Register the repository and the maintainer on Hosted Studionet.' : 'Submit one immutable version for independent evidence screening.'}
      </PageHead>
      <Suspense fallback={<p role="status">Loading the maintainer workspace…</p>}>
        <Maintainer publication={data.publication} scenarios={data.scenarios} policy={data.policy} setup={path === '/setup'} />
      </Suspense>
    </div>;
  } else if (path.startsWith('/scenario/')) {
    const scenario = data.scenarios.find((item) => item.slug === path.slice('/scenario/'.length));
    const matches = (release: Release) => scenario && release.commit === scenario.commit && release.artifact === scenario.artifact
      && release.evidence_digest === scenario.evidence_digest;
    const found = records.find(matches);
    const archived = data.publication.records.find(({ release }) => matches(release));
    content = scenario ? <DetailPage data={data} scenario={scenario} release={found ?? archived?.release}
      archived={archived} live={Boolean(found)} /> : <Missing />;
  } else if (path.startsWith('/release/')) {
    const found = records.find((record) => record.id === detailId);
    const archived = data.publication.records.find(({ release }) => release.id === detailId);
    const release = found ?? archived?.release;
    const scenario = data.scenarios.find((item) => item.commit === release?.commit && item.artifact === release.artifact);
    content = release ? <DetailPage data={data} scenario={scenario} release={release} archived={archived} live={Boolean(found)} />
      : live === 'loading' ? <div className="shell inner"><p role="status">Reading finalized state…</p></div> : <Missing />;
  } else content = <Missing />;

  return <><Header path={path} /><main id="content">{content}</main><Footer publication={data?.publication} /></>;
}

createRoot(document.getElementById('root')!).render(<App />);

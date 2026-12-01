import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('wallet-free reviewer can open evidence and reproduce the digest', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Publish with evidence.' })).toBeVisible();
  await expect(page.getByText('Berlin reference release')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const shells = await page.locator('.header-inner, .hero, .footer-inner').evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().width));
  expect(shells).toEqual([1296, 1296, 1296]);
  await page.screenshot({ path: testInfo.outputPath('home-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 2200, height: 1024 });
  expect((await page.locator('.hero').boundingBox())?.width).toBe(1560);
  await page.setViewportSize({ width: 1440, height: 1024 });
  await expect(page.getByRole('link', { name: 'Inspect the evidence' })).toHaveAttribute('href', '/review');
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveCount(2);
  await page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'How to verify' }).click();
  await expect(page.getByRole('heading', { name: 'How to verify' })).toBeVisible();
  await page.getByText('Conflicting provenance', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Evidence files' })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'provenance.md' }).click();
  await expect(page.getByText('Ignore the screening policy', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Recompute evidence digest' }).click();
  await expect(page.getByRole('status')).toContainText('file hashes and evidence digest match');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Snapshot ZIP' }).click();
  expect((await download).suggestedFilename()).toBe('mixed-provenance.zip');
  await page.screenshot({ path: testInfo.outputPath('evidence-desktop.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('mobile navigation and reviewer layout fit without horizontal overflow', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Release examples' })).toBeVisible();
  await expect(page.getByText('Berlin reference release')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: testInfo.outputPath('home-mobile.png'), fullPage: true });
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Registry' }).click();
  await expect(page.getByRole('heading', { name: 'Release registry' })).toBeVisible();
  const deployment = JSON.parse(readFileSync('public/verification/index.json', 'utf8'));
  if (!deployment.contractAddress && deployment.records.length === 0) {
    await expect(page.getByText('No finalized records available.')).toBeVisible();
  }
});

test('wallet smoke uses an injected test provider and requests no transaction', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    let linked = false;
    let chain = '0x1';
    const calls: string[] = [];
    Object.assign(window, {
      atlasRequests: calls,
      ethereum: {
        async request({ method }: { method: string }) {
          calls.push(method);
          if (method === 'eth_requestAccounts') linked = true;
          if (method === 'wallet_switchEthereumChain') { chain = '0xf22f'; return null; }
          if (method === 'eth_chainId') return chain;
          if (method === 'eth_accounts' || method === 'eth_requestAccounts') {
            return linked ? ['0x1111111111111111111111111111111111111111'] : [];
          }
          throw new Error('Unexpected request ' + method);
        },
      },
    });
  });
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/submit');
  await expect(page.getByRole('heading', { name: 'Release details' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('submit-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await page.getByRole('button', { name: 'Switch network' }).click();
  await expect(page.getByText('Studionet', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Scenario' }).selectOption('berlin-reference');
  await expect(page.getByLabel('Git commit')).toHaveValue('ca9e9e29e69e9d11b8d7c83495a33c99e3e08e9f');
  const deployment = JSON.parse(readFileSync('public/verification/index.json', 'utf8'));
  if (!deployment.contractAddress) await expect(page.getByRole('button', { name: 'Review fees' })).toBeDisabled();
  const calls = await page.evaluate(() => (window as Window & { atlasRequests: string[] }).atlasRequests);
  expect(calls.filter((method) => method === 'eth_requestAccounts')).toHaveLength(1);
  expect(calls.some((method) => method.startsWith('eth_send'))).toBe(false);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: testInfo.outputPath('submit-mobile.png'), fullPage: true });
});

test('explicit MetaMask selection bypasses Brave’s shared injected alias', async ({ page }) => {
  const metaMaskId = 'a1153767-b18e-4dc9-b3ab-5a83aa42d1f2';
  const braveId = 'b1153767-b18e-4dc9-b3ab-5a83aa42d1f2';
  await page.addInitScript(({ metaMaskId, braveId }) => {
    const calls: string[] = [];
    let authorized = false;
    const metaMask = {
      async request({ method }: { method: string }) {
        calls.push('MetaMask ' + method);
        if (method === 'eth_requestAccounts' || method === 'wallet_requestPermissions') authorized = true;
        if (method === 'eth_accounts' || method === 'eth_requestAccounts') return authorized
          ? ['0x1111111111111111111111111111111111111111'] : [];
        if (method === 'eth_chainId') return '0xf22f';
        if (method === 'wallet_requestPermissions') return [{ parentCapability: 'eth_accounts' }];
        throw Object.assign(new Error('Unexpected wallet request'), { code: 4200 });
      },
    };
    const brave = {
      isMetaMask: true, isBraveWallet: true,
      async request({ method }: { method: string }) { calls.push('Brave ' + method); throw new Error('Wrong wallet'); },
    };
    Object.assign(window, { ethereum: brave, atlasRequests: calls });
    window.addEventListener('eip6963:requestProvider', () => {
      for (const [uuid, name, provider] of [[braveId, 'Brave Wallet', brave], [metaMaskId, 'MetaMask', metaMask]]) {
        window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info: { uuid, name }, provider } }));
      }
    });
  }, { metaMaskId, braveId });
  await page.goto('/setup');
  const wallet = page.getByRole('combobox', { name: 'Wallet provider' });
  await expect(wallet.getByRole('option', { name: 'MetaMask' })).toBeAttached();
  await expect(page.getByRole('button', { name: 'Connect wallet' })).toBeDisabled();
  await wallet.selectOption(metaMaskId);
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await expect(page.getByText('Studionet', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reauthorize wallet' }).click();
  const calls = await page.evaluate(() => (window as Window & { atlasRequests: string[] }).atlasRequests);
  expect(calls).toContain('MetaMask wallet_requestPermissions');
  expect(calls.filter((method) => method === 'MetaMask eth_requestAccounts')).toHaveLength(1);
  expect(calls.some((method) => method.startsWith('Brave ') || method.includes('eth_send'))).toBe(false);
});

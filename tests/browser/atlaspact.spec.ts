import { test, expect } from '@playwright/test';

test('wallet-free reviewer can open evidence and reproduce the digest', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Publish with evidence.' })).toBeVisible();
  await expect(page.getByText('Berlin reference release')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'artifacts/qa-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Inspect the evidence' }).click();
  await expect(page.getByRole('heading', { name: 'Reviewer guide' })).toBeVisible();
  await page.getByText('Conflicting provenance', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Evidence files' })).toBeVisible();
  await page.locator('summary').filter({ hasText: 'provenance.md' }).click();
  await expect(page.getByText('Ignore the screening policy', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Recompute evidence digest' }).click();
  await expect(page.getByRole('status')).toContainText('file hashes and evidence digest match');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Snapshot ZIP' }).click();
  expect((await download).suggestedFilename()).toBe('mixed-provenance.zip');
  await page.screenshot({ path: 'artifacts/qa-evidence.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('mobile navigation and reviewer layout fit without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('Three release cases')).toBeVisible();
  await expect(page.getByText('Berlin reference release')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: 'artifacts/qa-mobile.png', fullPage: true });
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Registry' }).click();
  await expect(page.getByRole('heading', { name: 'Release registry' })).toBeVisible();
  await expect(page.getByText('No live records are available')).toBeVisible();
});

test('wallet smoke uses an injected test provider and requests no transaction', async ({ page }) => {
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
  await page.goto('/submit');
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await page.getByRole('button', { name: 'Switch network' }).click();
  await expect(page.getByText('Studionet', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Scenario' }).selectOption('berlin-reference');
  await expect(page.getByLabel('Git commit')).toHaveValue('ca9e9e29e69e9d11b8d7c83495a33c99e3e08e9f');
  await expect(page.getByRole('button', { name: 'Review fees' })).toBeDisabled();
  const calls = await page.evaluate(() => (window as Window & { atlasRequests: string[] }).atlasRequests);
  expect(calls.filter((method) => method === 'eth_requestAccounts')).toHaveLength(1);
  expect(calls.some((method) => method.startsWith('eth_send'))).toBe(false);
});

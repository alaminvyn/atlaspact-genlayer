import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const index = JSON.parse(readFileSync('public/verification/index.json', 'utf8'));
const fixtures = JSON.parse(readFileSync('public/verification/scenarios.json', 'utf8'));

test.skip(index.records.length !== 3, 'Three verified Studio records are required');

test('an anonymous desktop reviewer reads live decisions and finalized receipts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/review');
  await expect(page.getByText('Live finalized registry')).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => 'ethereum' in window)).toBe(false);
  for (const fixture of fixtures) {
    const record = index.records.find(({ release }: { release: { commit: string } }) => release.commit === fixture.commit);
    await page.goto(`/scenario/${fixture.slug}`);
    await expect(page.getByText('Live finalized', { exact: true }).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.decision-panel .badge')).toHaveText(new RegExp(fixture.expected, 'i'));
    await expect(page.getByRole('link', { name: 'Studio explorer' })).toHaveAttribute('href', new RegExp(record.tx + '$'));
    const receipt = await page.request.get(record.receipt);
    expect(receipt.ok()).toBe(true);
    expect(await receipt.json()).toMatchObject({
      status: 'FINALIZED',
      execution: 'FINISHED_WITH_RETURN',
      release: { evidence_digest: fixture.evidence_digest, status: fixture.expected },
    });
  }
  await page.screenshot({ path: 'artifacts/qa-live-desktop.png', fullPage: true });
});

test('anonymous mobile reviewer sees archived receipts when the Studio RPC is unavailable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://studio.genlayer.com/api', (route) => route.abort());
  await page.goto('/review');
  await expect(page.getByText('Live registry unavailable')).toBeVisible();
  await expect(page.getByText('Archived verified', { exact: true })).toHaveCount(3);
  await page.getByText('Conflicting provenance', { exact: true }).click();
  await expect(page.getByText('Archived verification', { exact: true }).first()).toBeVisible();
  await expect(page.locator('.decision-panel .badge')).toHaveText(/review/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: 'artifacts/qa-live-mobile.png', fullPage: true });
});

import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const index = JSON.parse(readFileSync('public/verification/index.json', 'utf8'));
const fixtures = JSON.parse(readFileSync('public/verification/scenarios.json', 'utf8'));

test.skip(index.records.length !== 3, 'Three verified Studio records are required');

test('an anonymous desktop reviewer reads live decisions and finalized receipts', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/registry');
  await expect(page.getByText('Live finalized registry')).toBeVisible({ timeout: 30_000 });
  for (const fixture of fixtures) {
    await expect(page.getByRole('link', { name: new RegExp(fixture.title) })).toHaveCount(1);
  }
  await expect(page.getByText('Archived verified', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('registry-desktop.png'), fullPage: true });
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
});

test('anonymous mobile reviewer sees one archived listing while Studio loads or is unavailable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let finishRead!: () => void;
  const readPending = new Promise<void>((resolve) => { finishRead = resolve; });
  await page.route('https://studio.genlayer.com/api', async (route) => {
    await readPending;
    await route.abort();
  });
  try {
    await page.goto('/registry');
    await expect(page.getByRole('status')).toHaveText('Checking live registry');
    await expect(page.getByText('Archived verified', { exact: true })).toHaveCount(3);
    await expect(page.getByRole('link', { name: /Conflicting provenance/ })).toHaveCount(1);
    await expect(page.getByRole('link', { name: /Conflicting provenance/ })).toHaveAttribute('href', /^\/release\//);
    await page.screenshot({ path: testInfo.outputPath('registry-mobile-loading.png'), fullPage: true });
  } finally {
    finishRead();
  }
  await expect(page.getByRole('status')).toHaveText('Live registry unavailable');
  await expect(page.getByText('Archived verified', { exact: true })).toHaveCount(3);
  await page.getByRole('link', { name: /Conflicting provenance/ }).click();
  await expect(page.getByRole('link', { name: 'Receipt JSON' })).toBeVisible();
  await page.goto('/review');
  await expect(page.getByText('Live registry unavailable')).toBeVisible();
  await expect(page.getByText('Archived verified', { exact: true })).toHaveCount(3);
  await page.getByText('Conflicting provenance', { exact: true }).click();
  await expect(page.getByText('Archived verification', { exact: true }).first()).toBeVisible();
  await expect(page.locator('.decision-panel .badge')).toHaveText(/review/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: testInfo.outputPath('evidence-mobile.png'), fullPage: true });
});

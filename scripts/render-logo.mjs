import { chromium } from '@playwright/test';
import { copyFileSync, readFileSync } from 'node:fs';

const logo = readFileSync('public/brand/logo.svg', 'utf8');
const browser = await chromium.launch({ executablePath: process.env.ATLASPACT_CHROMIUM || undefined });
try {
  for (const [size, path] of [[1024, 'public/brand/logo.png'], [180, 'public/brand/apple-touch-icon.png']]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<!doctype html><style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${logo}`);
    await page.screenshot({ path, omitBackground: true });
    await page.close();
  }
  copyFileSync('public/brand/logo.png', 'submission-assets/project-logo.png');
} finally {
  await browser.close();
}

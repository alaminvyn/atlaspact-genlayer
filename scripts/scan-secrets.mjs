import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const rules = [
  ['PEM private key', /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  ['GitHub credential', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ['Secret assignment', /\b(?:PRIVATE_KEY|SEED_PHRASE|GITHUB_TOKEN|VERCEL_TOKEN|API_SECRET)\s*[:=]\s*['"]?[A-Za-z0-9_-]{24,}/],
];
const files = [...new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean))];
let flagged = false;
for (const path of files) {
  if (statSync(path).size > 2_000_000 || /\.(?:png|zip)$/.test(path) || path.endsWith('scan-secrets.mjs')) continue;
  const content = readFileSync(path, 'utf8');
  for (const [label, pattern] of rules) {
    if (pattern.test(content)) { console.error(`${label}: ${path}`); flagged = true; }
  }
}
if (flagged) process.exitCode = 1;
else console.log(`Secret pattern scan passed across ${files.length} tracked or publishable files.`);

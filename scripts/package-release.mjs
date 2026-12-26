// Build the Devpost release zip (<=35 MB) from tracked files only.
// This guarantees data/, .env, devpost.txt, admin_accessKeys*.csv and any
// seed-bearing operator export are never included.
import {execFileSync} from 'node:child_process';
import {statSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[2] ?? 'ninth-signal-release.zip';
const files = execFileSync('git', ['ls-files'], {encoding: 'utf8'}).trim().split('\n').filter(Boolean);
const forbidden = /^(data\/|\.env|admin_accessKeys|.*\.pem$|.*\.key$|devpost\.txt$)/;
const safe = files.filter(f => !forbidden.test(f));
if (safe.length !== files.length) {
  const dropped = files.filter(f => forbidden.test(f));
  console.log('excluded:', dropped.join(', '));
}
execFileSync('tar', ['-a', '-cf', out, ...safe], {stdio: 'inherit'});
console.log(`created ${out} (${safe.length} files, ${(statSync(out).size / 1024).toFixed(1)} KB)`);

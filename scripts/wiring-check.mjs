// Static wiring check: every element id referenced by a page's JS must exist in its HTML.
// Catches typos that would otherwise only surface in a browser.
import {readFileSync} from 'node:fs';

const pairs = [
  ['public/app.js', 'public/index.html'],
  ['public/operator.js', 'public/operator.html'],
];

let failures = 0;
for (const [jsPath, htmlPath] of pairs) {
  const source = readFileSync(jsPath, 'utf8');
  const page = readFileSync(htmlPath, 'utf8');
  const ids = [...new Set([...source.matchAll(/\$\(\s*'([^']+)'\s*\)/g)].map(match => match[1]))];
  const missing = ids.filter(id => !page.includes(`id="${id}"`));
  console.log(`${jsPath} -> ${ids.length} ids referenced, missing: ${missing.length ? missing.join(', ') : 'none'}`);
  if (missing.length) failures++;
}
process.exit(failures ? 1 : 0);

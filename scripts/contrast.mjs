#!/usr/bin/env node
// WCAG 2.x contrast audit for the NINTH SIGNAL palette.
//
// The palette is parsed from the :root block in public/style.css so the audit
// stays in sync with the CSS instead of duplicating the colors. Hard-coded UI
// colors that live outside :root are listed as literals in PAIRS below.
//
// Zero dependencies, no network. Exit code 1 if any pair fails AA normal text.

import { readFileSync } from 'node:fs';

const CSS_URL = new URL('../public/style.css', import.meta.url);
const css = readFileSync(CSS_URL, 'utf8');

// --- palette ---------------------------------------------------------------

function parseRootTokens(source) {
  const root = source.match(/:root\s*\{([^}]*)\}/s);
  if (!root) throw new Error('public/style.css has no :root block');

  const tokens = new Map();
  for (const match of root[1].matchAll(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) {
    tokens.set(match[1], match[2].toLowerCase());
  }
  if (tokens.size === 0) throw new Error('no --token:#hex declarations found in :root');
  return tokens;
}

const tokens = parseRootTokens(css);

function resolveColor(ref) {
  if (ref.startsWith('#')) return ref.toLowerCase();
  const name = ref.startsWith('--') ? ref.slice(2) : ref;
  const hex = tokens.get(name);
  if (!hex) throw new Error(`public/style.css :root is missing --${name}`);
  return hex;
}

// --- WCAG 2.x math ---------------------------------------------------------

function toRgb(hex) {
  let digits = hex.replace(/^#/, '');
  if (digits.length === 3 || digits.length === 4) {
    digits = [...digits].map((digit) => digit + digit).join('');
  }
  if (digits.length !== 6 && digits.length !== 8) {
    throw new Error(`unsupported hex color: ${hex}`);
  }
  return {
    r: parseInt(digits.slice(0, 2), 16),
    g: parseInt(digits.slice(2, 4), 16),
    b: parseInt(digits.slice(4, 6), 16),
  };
}

// sRGB channel -> linear light, per WCAG 2.x.
function linearize(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance({ r, g, b }) {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrastRatio(foreground, background) {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [lighter, darker] = a >= b ? [a, b] : [b, a];
  return (lighter + 0.05) / (darker + 0.05);
}

// --- pairs under audit -----------------------------------------------------
// Every pair here is text, so AA normal (4.5) is the hard gate; the large-text
// column is printed for information. A token reference like '--muted' comes
// from :root; a literal like '#142b40' is a hard-coded UI color.

const AA_NORMAL = 4.5;
const AA_LARGE = 3;

const PAIRS = [
  { label: 'text on bg', fg: '--text', bg: '--bg' },
  { label: 'muted on bg', fg: '--muted', bg: '--bg' },
  { label: 'muted on panel', fg: '--muted', bg: '--panel' },
  { label: 'accent on panel', fg: '--accent', bg: '--panel' },
  { label: 'accent on bg', fg: '--accent', bg: '--bg' },
  { label: 'gold on panel', fg: '--gold', bg: '--panel' },
  // graph node text on node fill
  { label: '#c1cfda on #142b40', fg: '#c1cfda', bg: '#142b40' },
  // primary button label on the accent fill
  { label: '#09251f on accent', fg: '#09251f', bg: '--accent' },
  // feedback message text on its background
  { label: 'accent on #102b2c', fg: '--accent', bg: '#102b2c' },
  // error feedback text on its background (only if the color is still in use)
  { label: 'gold on #2b2118', fg: '--gold', bg: '#2b2118', onlyIfInCss: true },
];

const rows = [];
for (const pair of PAIRS) {
  if (pair.onlyIfInCss && !css.toLowerCase().includes(pair.bg.toLowerCase())) continue;
  const fg = resolveColor(pair.fg);
  const bg = resolveColor(pair.bg);
  const ratio = contrastRatio(toRgb(fg), toRgb(bg));
  rows.push({
    label: pair.label,
    fg,
    bg,
    ratio,
    aaNormal: ratio >= AA_NORMAL,
    aaLarge: ratio >= AA_LARGE,
  });
}

// --- report ----------------------------------------------------------------

const columns = [
  { header: 'pair', cell: (row) => row.label },
  { header: 'ratio', cell: (row) => `${row.ratio.toFixed(2)}:1` },
  { header: `AA normal (>=${AA_NORMAL.toFixed(1)})`, cell: (row) => (row.aaNormal ? 'PASS' : 'FAIL') },
  { header: `AA large (>=${AA_LARGE.toFixed(1)})`, cell: (row) => (row.aaLarge ? 'PASS' : 'FAIL') },
];

for (const column of columns) {
  column.values = rows.map(column.cell);
  column.width = Math.max(column.header.length, ...column.values.map((value) => value.length));
}

const formatRow = (cells) =>
  cells
    .map((cell, index) => String(cell).padEnd(columns[index].width))
    .join('  ')
    .trimEnd();

console.log('WCAG 2.x contrast audit');
console.log(`palette: ${[...tokens].map(([name, hex]) => `--${name} ${hex}`).join('  ')}`);
console.log();
console.log(formatRow(columns.map((column) => column.header)));
console.log(columns.map((column) => '-'.repeat(column.width)).join('  '));
for (const [index, row] of rows.entries()) {
  console.log(formatRow(columns.map((column) => column.values[index])));
}
console.log();

const failures = rows.filter((row) => !row.aaNormal);
if (failures.length === 0) {
  console.log(`All ${rows.length} pairs pass AA normal text (${AA_NORMAL}).`);
} else {
  console.log(`${failures.length} of ${rows.length} pairs fail AA normal text (${AA_NORMAL}):`);
  for (const row of failures) {
    console.log(`  - ${row.label}: ${row.ratio.toFixed(2)}:1 (${row.fg} on ${row.bg})`);
  }
}

process.exitCode = failures.length === 0 ? 0 : 1;

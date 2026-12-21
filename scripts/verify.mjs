#!/usr/bin/env node
// Independent certificate verifier for an operator export.
// Usage: node scripts/verify.mjs <operator-export.json>
// Recomputes every certificate from (mission, seed, accepted prefix) using the pure
// engine. It trusts nothing from the server except the mission seed and symbol chain,
// then proves the chain is consistent with them.
import {readFileSync} from 'node:fs';
import {verifyChain, hash, ENGINE_VERSION} from '../engine.mjs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/verify.mjs <operator-export.json>');
  process.exit(2);
}

let data;
try {
  data = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.error(`cannot read export: ${error.message}`);
  process.exit(2);
}

let failures = 0;
const missions = [];
if (data.state) missions.push({label: 'current mission', mission: data.state});
for (const entry of data.archive ?? []) missions.push({label: `archive ${entry.id}`, mission: entry.mission});

if (!missions.length) {
  console.log('no missions in export');
} else {
  for (const {label, mission} of missions) {
    if (mission.engineVersion !== ENGINE_VERSION) {
      console.log(`${label}: FAIL unknown engine version ${mission.engineVersion}`);
      failures++;
      continue;
    }
    const result = verifyChain(mission.certificates, {
      mission: mission.id,
      seed: mission.seed,
      symbols: mission.symbols,
      assisted: mission.certificates.map(certificate => certificate.assisted),
    });
    console.log(`${label}: ${result.ok ? 'OK' : `FAIL ${result.reason}`} (${mission.symbols.length}/9 signals)`);
    if (!result.ok) failures++;
  }
}

if (data.manifest) {
  const {manifest, ...content} = data;
  const valid = hash(content) === manifest.checksum;
  console.log(`export manifest: ${valid ? 'OK' : 'MISMATCH'}`);
  if (!valid) failures++;
}

process.exit(failures ? 1 : 0);

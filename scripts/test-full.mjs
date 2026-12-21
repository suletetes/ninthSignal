// Runs the property suite at the formal acceptance size (10000 missions).
import {spawnSync} from 'node:child_process';

const result = spawnSync(process.execPath, ['--test', 'tests/property/engine.property.test.mjs'], {
  stdio: 'inherit',
  env: {...process.env, FULL: '1'},
});
process.exit(result.status ?? 1);

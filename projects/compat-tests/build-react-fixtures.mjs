import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
for (const name of ['react16-14', 'react17', 'react18-strict', 'react19']) {
    const cwd = resolve(here, 'fixtures', name);
    const run = spawnSync('npm', ['test'], { cwd, stdio: 'inherit' });
    if (run.status !== 0) process.exit(run.status || 1);
}

import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
for (const name of ['react17', 'react18-strict', 'react19']) {
    const cwd = resolve(here, 'fixtures', name);
    const build = spawnSync(resolve(here, '../client-api-react/node_modules/.bin/esbuild'), [
        resolve(here, '../client-api-react/src/index.js'), '--bundle', '--target=es2018',
        '--loader:.js=jsx', '--format=cjs', '--platform=node', '--external:react',
        '--external:react-dom', '--external:@graphistry/client-api', `--outfile=${resolve(cwd, 'Graphistry.cjs')}`
    ], { cwd, stdio: 'inherit' });
    if (build.status !== 0) process.exit(build.status || 1);
    const run = spawnSync('npm', ['test'], { cwd, stdio: 'inherit' });
    if (run.status !== 0) process.exit(run.status || 1);
}

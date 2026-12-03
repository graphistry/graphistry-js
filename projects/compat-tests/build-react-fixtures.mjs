import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
for (const name of ['react16-14', 'react17', 'react18-strict', 'react19']) {
    const cwd = resolve(here, 'fixtures', name);
    const clientApiLink = resolve(cwd, 'node_modules/@graphistry/client-api');
    if (!existsSync(clientApiLink)) {
        // Remove a stale symlink left by a prior checkout/mount before linking.
        try {
            if (lstatSync(clientApiLink).isSymbolicLink()) unlinkSync(clientApiLink);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
        mkdirSync(dirname(clientApiLink), { recursive: true });
        symlinkSync(resolve(here, '../client-api'), clientApiLink, 'dir');
    }
    const build = spawnSync(resolve(here, '../client-api/node_modules/.bin/esbuild'), [
        resolve(here, '../client-api-react/src/index.js'), '--bundle', '--target=es2018',
        '--loader:.js=jsx', '--format=cjs', '--platform=node', '--external:react',
        '--external:react-dom', '--external:@graphistry/client-api', '--external:prop-types',
        '--external:shallowequal', '--external:uuid', `--outfile=${resolve(cwd, 'Graphistry.cjs')}`
    ], { cwd, stdio: 'inherit' });
    if (build.status !== 0) process.exit(build.status || 1);
    const run = spawnSync('npm', ['test'], { cwd, stdio: 'inherit' });
    if (run.status !== 0) process.exit(run.status || 1);
}

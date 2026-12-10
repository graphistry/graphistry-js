import { build } from 'esbuild';

const entryPoints = ['src/hooks.js'];
const shared = {
    entryPoints,
    bundle: true,
    target: 'es6',
    loader: { '.js': 'jsx' },
    external: ['react', 'react-dom', '@graphistry/client-api', '@graphistry/client-api-react'],
    banner: { js: "'use client';" }
};

await build({ ...shared, format: 'esm', outfile: 'dist/hooks.mjs' });
await build({ ...shared, format: 'cjs', outfile: 'dist/hooks.cjs' });

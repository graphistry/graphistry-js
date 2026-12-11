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
// Same ESM build with a .js extension for the hooks/package.json "module" field: exports-unaware
// bundlers such as webpack 4 read it as auto-detected JavaScript, so named imports from CommonJS
// react work (they fail from .mjs, which webpack 4 treats as strict ESM).
await build({ ...shared, format: 'esm', outfile: 'dist/hooks.esm.js' });
await build({ ...shared, format: 'cjs', outfile: 'dist/hooks.cjs' });

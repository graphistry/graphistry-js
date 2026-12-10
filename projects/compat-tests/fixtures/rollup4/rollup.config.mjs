import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';

export default {
    input: 'src/index.mjs',
    external: ['react', 'react-dom'],
    plugins: [nodeResolve(), commonjs()],
    output: { file: 'dist/bundle.mjs', format: 'es' },
    // Rollup only warns when a package import does not resolve and then leaves it external; fail instead.
    onwarn(warning, warn) {
        if (warning.code === 'UNRESOLVED_IMPORT') throw new Error(warning.message);
        warn(warning);
    }
};

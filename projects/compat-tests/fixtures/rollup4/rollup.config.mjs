import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
export default { input: 'src/index.mjs', external: ['react', 'react-dom'], plugins: [nodeResolve(), commonjs()], output: { file: 'dist/bundle.mjs', format: 'es' } };

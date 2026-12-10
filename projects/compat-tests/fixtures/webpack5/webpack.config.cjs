const path = require('node:path');
module.exports = { mode: 'production', target: 'node', entry: './src/index.js', output: { path: path.resolve(__dirname, 'dist'), filename: 'bundle.cjs', library: { type: 'commonjs2' } }, externals: { react: 'commonjs react', 'react-dom': 'commonjs react-dom' } };

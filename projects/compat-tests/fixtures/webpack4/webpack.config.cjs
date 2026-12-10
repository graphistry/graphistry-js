const path = require('node:path');

// webpack 4.47 (acorn 6) cannot parse the modern syntax in the published builds, as was already true
// for the published 5.x packages. Like a real webpack 4 app, the fixture transpiles the @graphistry
// packages with Babel and leaves ES modules to webpack.
module.exports = {
    mode: 'production',
    target: 'node',
    entry: './src/index.js',
    output: { path: path.resolve(__dirname, 'dist'), filename: 'bundle.cjs', libraryTarget: 'commonjs2' },
    externals: { react: 'commonjs react', 'react-dom': 'commonjs react-dom' },
    module: {
        rules: [{
            test: /\.[cm]?js$/,
            include: [/node_modules[\\/]@graphistry[\\/]/],
            use: {
                loader: 'babel-loader',
                options: { babelrc: false, configFile: false, presets: [['@babel/preset-env', { targets: { node: '10' }, modules: false }]] }
            }
        }]
    }
};

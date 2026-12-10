// Jest 27 predates package.json "exports": it resolves the package root through "main".
const { Graphistry } = require('@graphistry/client-api-react');
const pkg = require('@graphistry/client-api-react/package.json');

test('package root resolves the CommonJS build through Jest 27', () => {
    expect(require.resolve('@graphistry/client-api-react')).toMatch(/[\\/]dist[\\/]index\.cjs\.min\.js$/);
    expect(pkg.main).toBe('dist/index.cjs.min.js');
    expect(Graphistry).toBeTruthy();
    expect(Graphistry.defaultProps.play).toBe(5);
});

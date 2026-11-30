# Private React and packed-consumer checks

Each React fixture has its own lockfile and installs exactly one React/ReactDOM version. Install
each fixture and run the matrix with:

```sh
for fixture in react17 react18-strict react19; do
  (cd fixtures/$fixture && npm ci)
done
npm run test:react-matrix
```

The packed-consumer smoke expects built `client-api`, `client-api-react`, `js-upload-api`, and
`node-api` packages. It runs `npm pack`, installs those tarballs into clean temporary CJS and ESM
consumers, then checks runtime imports, TypeScript declarations, `module`, and `jsnext:main`:

```sh
npm run test:packed
```

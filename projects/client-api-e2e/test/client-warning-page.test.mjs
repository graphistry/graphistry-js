import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const bundlePath = process.env.A5_CLIENT_API_IIFE || resolve(here, '../../client-api/dist/index.full.iife.js');
const bundle = await readFile(bundlePath, 'utf8');
assert.ok(bundle.length > 0, 'the installed browser IIFE bundle is present');

const pageWithTwoBundles = '<!doctype html><meta charset="utf-8">'
    + '<script src="/client-api.js?copy=first"></script>'
    + '<script>window.firstGraphistryApi = window.GraphistryModule;</script>'
    + '<script src="/client-api.js?copy=second"></script>'
    + '<script>window.secondGraphistryApi = window.GraphistryModule;</script>';
const pageWithOneBundle = '<!doctype html><meta charset="utf-8">'
    + '<script src="/client-api.js?copy=fresh-page"></script>'
    + '<script>window.singleGraphistryApi = window.GraphistryModule;</script>';

let server;
let origin;
const requestUrls = [];
const listen = (host) => new Promise((resolve, reject) => {
    host.once('error', reject);
    host.listen(0, '127.0.0.1', () => resolve(host.address().port));
});

test('separately loaded packed browser bundles share a page warning and a fresh page warns independently', async () => {
    server = createServer((request, response) => {
        requestUrls.push(request.url);
        if (request.url.startsWith('/client-api.js')) {
            response.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
            response.end(bundle);
        } else if (request.url === '/two-bundles') {
            response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
            response.end(pageWithTwoBundles);
        } else if (request.url === '/one-bundle') {
            response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' });
            response.end(pageWithOneBundle);
        } else {
            response.writeHead(404);
            response.end('not found');
        }
    });
    const port = await listen(server);
    origin = 'http://127.0.0.1:' + port;
    const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
    const externalRequests = [];
    try {
        const samePage = await browser.newPage();
        samePage.on('request', (request) => {
            if (new URL(request.url()).origin !== origin) externalRequests.push(request.url());
        });
        const pageErrors = [];
        samePage.on('pageerror', (error) => pageErrors.push(error.message));
        await samePage.goto(origin + '/two-bundles');
        const twoBundleResult = await samePage.evaluate(() => {
            const warnings = [];
            const originalWarn = console.warn;
            console.warn = (...args) => warnings.push(args.map(String).join(' '));
            try {
                if (typeof firstGraphistryApi?.Client !== 'function' || typeof secondGraphistryApi?.ClientPKey !== 'function') {
                    throw new Error('two distinct packed IIFE bundle exports were not loaded');
                }
                const distinctBundles = firstGraphistryApi !== secondGraphistryApi;
                new firstGraphistryApi.Client('', '');
                const afterFirst = warnings.slice();
                new secondGraphistryApi.ClientPKey('', '');
                const afterSecond = warnings.slice();
                const marker = Symbol.for('@graphistry/client-api/browser-credential-client-deprecation-warning');
                const markerDescriptor = Object.getOwnPropertyDescriptor(window, marker);
                return { distinctBundles, afterFirst, afterSecond, markerEnumerable: markerDescriptor?.enumerable };
            } finally {
                console.warn = originalWarn;
            }
        });
        assert.equal(twoBundleResult.distinctBundles, true);
        assert.equal(twoBundleResult.afterFirst.length, 1, 'first bundle constructor warns once immediately');
        assert.match(twoBundleResult.afterFirst[0], /@graphistry\/node-api/);
        assert.equal(twoBundleResult.afterSecond.length, 1, 'second bundle shares the same page marker');
        assert.equal(twoBundleResult.markerEnumerable, false);
        assert.deepEqual(pageErrors, []);

        const freshPage = await browser.newPage();
        freshPage.on('request', (request) => {
            if (new URL(request.url()).origin !== origin) externalRequests.push(request.url());
        });
        freshPage.on('pageerror', (error) => pageErrors.push(error.message));
        await freshPage.goto(origin + '/one-bundle');
        const freshPageWarnings = await freshPage.evaluate(() => {
            const warnings = [];
            const originalWarn = console.warn;
            console.warn = (...args) => warnings.push(args.map(String).join(' '));
            try {
                new singleGraphistryApi.ClientPKey('', '');
                return warnings;
            } finally {
                console.warn = originalWarn;
            }
        });
        assert.equal(freshPageWarnings.length, 1, 'a fresh browser page gets its own warning');
        assert.match(freshPageWarnings[0], /@graphistry\/node-api/);
        assert.deepEqual(pageErrors, []);
        assert.deepEqual(externalRequests, []);
        assert.deepEqual(requestUrls.filter((url) => url.startsWith('/client-api.js')), [
            '/client-api.js?copy=first',
            '/client-api.js?copy=second',
            '/client-api.js?copy=fresh-page'
        ]);
    } finally {
        await browser.close();
    }
});

after(async () => {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

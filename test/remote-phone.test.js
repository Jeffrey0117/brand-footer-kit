'use strict';
// 遠端手機:各站只放一行 <script>,手機的畫面、樣式、資料都從 GitHub Pages 讀。
// 改手機只要推 kit(docs/phone.js),不用重新部署每個站。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const createBrandFooter = require('..');
const { buildBrowserPhone } = require('../scripts/build-browser');

const brand = { name: '切版職人', home: 'https://jeffrey0117.github.io/' };
const owner = {
  name: '切版職人',
  school: 'https://classroo.tw/codecat2026',
  works: [
    { name: 'Pipee', url: 'https://pipee.tw/', dock: true },
    { name: 'takeENGLISH', url: 'https://phrase.pipee.tw/', group: '學英文' },
  ],
};

test('by default the card ships the dock plus one script tag, no phone markup or phone css', () => {
  const footer = createBrandFooter({ brand, owner });
  const h = footer.ownerCard({ currentUrl: 'https://phrase.pipee.tw/' });
  assert.match(h, /class="bfk-dock"|class="bfk-dock /);
  assert.doesNotMatch(h, /<div class="bfk-phone"/);
  assert.match(
    h,
    /<script src="https:\/\/jeffrey0117\.github\.io\/brand-footer-kit\/phone\.js" data-brand="https:\/\/jeffrey0117\.github\.io\/brand\.json" data-prefix="bfk" async><\/script>$/
  );
  assert.doesNotMatch(footer.css(), /\.bfk-phone\{/);
});

test('phone: "inline" keeps the old server-rendered phone', () => {
  const footer = createBrandFooter({ brand, owner, phone: 'inline' });
  assert.match(footer.ownerCard(), /<div class="bfk-phone"/);
  assert.match(footer.css(), /\.bfk-phone\{position:fixed/);
});

test('brandUrl and phoneUrl can be overridden, unsafe ones fall back to inline', () => {
  const custom = createBrandFooter({ brand, owner, brandUrl: 'https://x.example/b.json', phoneUrl: 'https://x.example/p.js' });
  assert.match(custom.ownerCard(), /<script src="https:\/\/x\.example\/p\.js" data-brand="https:\/\/x\.example\/b\.json"/);
  const bad = createBrandFooter({ brand, owner, phoneUrl: 'javascript:alert(1)' });
  assert.match(bad.ownerCard(), /<div class="bfk-phone"/);
});

test('docs/phone.js is the current build (run npm run build:browser after changing phone.js)', () => {
  // Windows checkout 會把換行轉成 CRLF,比對前統一
  const built = fs.readFileSync(path.join(__dirname, '..', 'docs', 'phone.js'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(built, buildBrowserPhone());
});

test('the browser bundle fetches brand.json and mounts the phone with its css', async () => {
  const inserted = [];
  const styles = [];
  const fakeScript = { dataset: { brand: 'https://b.example/brand.json', prefix: 'bfk' } };
  const body = { insertAdjacentHTML: (pos, html) => inserted.push(html) };
  const document = {
    currentScript: fakeScript,
    body,
    head: { appendChild: (el) => styles.push(el.textContent) },
    querySelector: () => null,
    createElement: () => ({ textContent: '' }),
    readyState: 'complete',
  };
  let fetched = '';
  const sandbox = {
    window: {},
    document,
    location: { href: 'https://www.phrase.pipee.tw/watch?x=1' },
    fetch: async (url) => {
      fetched = url;
      return { ok: true, json: async () => ({ brand, owner }) };
    },
    URL,
    console,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(buildBrowserPhone(), sandbox);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(fetched, 'https://b.example/brand.json');
  assert.equal(inserted.length, 1);
  assert.match(inserted[0], /^<div class="bfk-phone"/);
  assert.match(inserted[0], /href="https:\/\/classroo\.tw\/codecat2026\?from=phrase\.pipee\.tw"/);
  assert.match(inserted[0], /<li class="bfk-phone-app is-current">/);
  assert.match(styles.join(''), /\.bfk-phone\{position:fixed/);
});

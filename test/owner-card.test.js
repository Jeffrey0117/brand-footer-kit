'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const createBrandFooter = require('..');

const brand = { name: '切版職人', home: 'https://jeffrey0117.github.io/' };
const owner = {
  name: '切版職人',
  bio: '一個人做了一堆站',
  avatar: 'https://jeffrey0117.github.io/avatar.png',
  links: [
    { label: 'Pipee：說一句話做網站', url: 'https://pipee.tw/' },
    { label: '壞掉的', url: 'javascript:alert(1)' },
    { label: 'Pokkit', url: 'https://pokkit.pipee.tw/pricing' },
  ],
};

test('ownerCard renders name, bio, avatar and only safe links, in order', () => {
  const html = createBrandFooter({ brand, owner }).ownerCard();
  assert.match(html, /<aside class="bfk-owner"/);
  assert.match(html, /切版職人/);
  assert.match(html, /一個人做了一堆站/);
  assert.match(html, /src="https:\/\/jeffrey0117\.github\.io\/avatar\.png"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.ok(html.indexOf('pipee.tw/') < html.indexOf('pokkit.pipee.tw'));
  // 網址也印出來(像阿川那張卡),去掉 https:// 和結尾斜線
  assert.match(html, />pipee\.tw</);
  assert.match(html, />pokkit\.pipee\.tw\/pricing</);
});

test('ownerCard escapes text', () => {
  const html = createBrandFooter({ brand, owner: { name: '<b>x</b>', links: [] } }).ownerCard();
  assert.doesNotMatch(html, /<b>x<\/b>/);
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test('no avatar → first character of the name in a circle', () => {
  const html = createBrandFooter({ brand, owner: { name: '切版職人', links: [] } }).ownerCard();
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<span class="bfk-owner-avatar"[^>]*>切<\/span>/);
});

test('a link to the current site is left out', () => {
  const html = createBrandFooter({ brand, owner }).ownerCard({ currentUrl: 'https://pipee.tw/some/page' });
  assert.doesNotMatch(html, /href="https:\/\/pipee\.tw\/"/);
  assert.match(html, /pokkit\.pipee\.tw/);
});

test('no owner configured → ownerCard returns an empty string', () => {
  assert.equal(createBrandFooter({ brand }).ownerCard(), '');
});

test('css() includes the owner card styles', () => {
  assert.match(createBrandFooter({ brand, owner }).css(), /\.bfk-owner\{/);
});

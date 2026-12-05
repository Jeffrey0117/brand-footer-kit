'use strict';
// 作品 Dock:owner.works 有東西時,站長卡換成一排作品圖示(像 macOS 的 Dock),
// 滑過圖示跳出介紹卡。一樣是伺服器端字串,爬蟲看得到每個作品的連結。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const createBrandFooter = require('..');

const brand = { name: '切版職人', home: 'https://jeffrey0117.github.io/' };
const owner = {
  name: '切版職人',
  links: [{ label: '舊的連結', url: 'https://old.example/' }],
  works: [
    { name: 'Pipee', desc: '拖放部署，即時上線', url: 'https://pipee.tw/', icon: 'https://pipee.tw/apple-touch-icon.png' },
    { name: 'tunebox', desc: '共享點歌機', url: 'https://tunebox.example.com/' },
    { name: '壞掉的', desc: 'x', url: 'javascript:alert(1)' },
    { name: '<b>Pokkit</b>', desc: '隨手一丟就分享', url: 'https://pokkit.pipee.tw/', icon: 'javascript:alert(2)' },
  ],
};

const render = (currentUrl) => {
  const h = createBrandFooter({ brand, owner }).ownerCard({ currentUrl });
  return h.slice(0, h.indexOf('<div class="bfk-phone"')); // 只看 Dock(手機另有測試)
};

test('works → a dock with one icon per safe work, in order, links visible to crawlers', () => {
  const html = render();
  assert.match(html, /^<aside class="bfk-owner bfk-owner-dock"/);
  assert.equal((html.match(/class="bfk-dock-item"/g) || []).length, 3);
  assert.match(html, /bfk-dock-help/, 'plus the help icon');
  assert.doesNotMatch(html, /javascript:/);
  assert.ok(html.indexOf('https://pipee.tw/') < html.indexOf('tunebox.example.com'));
  assert.doesNotMatch(html, /old\.example/, 'the dock replaces the old link list');
});

test('each icon carries a hover card with name, description and the address', () => {
  const html = render();
  assert.match(html, /class="bfk-dock-tip"><strong>Pipee<\/strong><span>拖放部署，即時上線<\/span><span class="bfk-dock-url">pipee\.tw<\/span>/);
});

test('icon image when given, first letter otherwise; names are escaped', () => {
  const html = render();
  assert.match(html, /<img src="https:\/\/pipee\.tw\/apple-touch-icon\.png" alt=""/);
  assert.match(html, /<span class="bfk-dock-icon" aria-hidden="true">t<\/span>/);
  assert.match(html, /&lt;b&gt;Pokkit/);
  assert.doesNotMatch(html, /<b>Pokkit/);
});

test('the site you are on stays in the dock, marked like a running app', () => {
  const html = render('https://pipee.tw/pricing');
  assert.match(html, /<li class="bfk-dock-item is-current"><a href="https:\/\/pipee\.tw\/"[^>]*aria-current="page"/);
  assert.equal((html.match(/is-current/g) || []).length, 1);
});

test('title links to the project site', () => {
  assert.match(render(), /<a class="bfk-dock-title" href="https:\/\/jeffrey0117\.github\.io\/"[^>]*>切版職人的作品<\/a>/);
});

test('css includes the dock styles', () => {
  const css = createBrandFooter({ brand, owner }).css();
  assert.match(css, /\.bfk-dock-tip\{/);
  assert.match(css, /@media \(hover:none\)/);
});

test('many works → smaller icons so the dock stays one row', () => {
  const many = { ...owner, works: Array.from({ length: 15 }, (_, i) => ({ name: `w${i}`, url: `https://w${i}.example/` })) };
  const b = createBrandFooter({ brand, owner: many });
  assert.match(b.ownerCard(), /<ul class="bfk-dock bfk-dock-many">/);
  assert.match(b.css(), /\.bfk-dock-many \.bfk-dock-icon\{width:40px;height:40px/);
  assert.match(render(), /<ul class="bfk-dock">/, 'a short list keeps the normal size');
});

test('hover magnification never moves the layout (moving it made the hover jitter)', () => {
  // 推開鄰居用 margin 的話,圖示一動、滑鼠底下就換一個 → 來回抖。只能用 transform。
  const css = createBrandFooter({ brand, owner }).css();
  const hoverBlock = css.slice(css.indexOf('@media (hover:hover)'), css.indexOf('@media (hover:none)'));
  assert.doesNotMatch(hoverBlock, /margin/);
  assert.doesNotMatch(css, /transition:margin/);
});

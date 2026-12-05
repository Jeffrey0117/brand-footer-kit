'use strict';
// 分類堆疊:works 帶 group 的收進一個資料夾圖示(像 Mac Dock 右邊的堆疊),
// 滑過 / 點開跳出那一類的作品。沒帶 group 的照舊直接擺在 Dock 上。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const createBrandFooter = require('..');

const brand = { name: '切版職人', home: 'https://jeffrey0117.github.io/' };
const works = [
  { name: 'Pipee', url: 'https://pipee.tw/', icon: 'https://pipee.tw/i.png' },
  { name: 'takeENGLISH', desc: '這句英文怎麼說', url: 'https://phrase.pipee.tw/', icon: 'https://phrase.pipee.tw/i.png', group: '學英文' },
  { name: 'tunebox', url: 'https://tunebox.example/', icon: 'https://tunebox.example/f.svg', group: '小玩具' },
  { name: 'ReelScript', url: 'https://reelscript.example/', icon: 'https://reelscript.example/f.png', group: '學英文' },
  { name: '棋吧', url: 'https://qiba.pipee.tw/', group: '小玩具' },
  { name: 'Pokkit', url: 'https://pokkit.pipee.tw/' },
];
const render = (currentUrl) => createBrandFooter({ brand, owner: { name: '切版職人', works } }).ownerCard({ currentUrl });

test('ungrouped works sit on the dock, then a divider, then one stack per group in order', () => {
  const html = render();
  const order = ['>Pipee<', '>Pokkit<', 'bfk-dock-sep', 'aria-label="學英文', 'aria-label="小玩具'].map((s) => html.indexOf(s));
  order.forEach((i) => assert.ok(i > 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.equal((html.match(/class="bfk-dock-item bfk-dock-stack/g) || []).length, 2);
});

test('a stack holds real links to every work in its group, with names', () => {
  const html = render();
  const stack = html.slice(html.indexOf('aria-label="學英文'), html.indexOf('aria-label="小玩具'));
  assert.match(stack, /<a href="https:\/\/phrase\.pipee\.tw\/"/);
  assert.match(stack, /<a href="https:\/\/reelscript\.example\/"/);
  assert.match(stack, />takeENGLISH</);
  assert.match(stack, /class="bfk-stack-title">學英文<\/strong>/);
  assert.doesNotMatch(stack, /tunebox/);
});

test('the stack icon is a mosaic of the first icons in the group and can be focused (tap on phones)', () => {
  const html = render();
  assert.match(html, /<span class="bfk-dock-icon bfk-stack-icon" tabindex="0" role="button" aria-label="學英文:2 個作品">/);
  assert.match(html, /bfk-stack-icon"[^]*?<img src="https:\/\/phrase\.pipee\.tw\/i\.png"/);
});

test('the site you are on is marked inside its stack and on the stack itself', () => {
  const html = render('https://qiba.pipee.tw/');
  assert.match(html, /<li class="bfk-dock-item bfk-dock-stack is-current"/);
  assert.match(html, /<li class="bfk-stack-work is-current"><a href="https:\/\/qiba\.pipee\.tw\/"[^>]*aria-current="page"/);
});

test('css styles the stack panel and opens it on hover and on focus', () => {
  const css = createBrandFooter({ brand, owner: { name: '切版職人', works } }).css();
  assert.match(css, /\.bfk-stack-panel\{/);
  assert.match(css, /\.bfk-dock-stack:focus-within \.bfk-stack-panel/);
});

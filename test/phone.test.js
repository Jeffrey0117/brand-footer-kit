'use strict';
// 假手機:右下角一個小手機圖示,點了展開成手機桌面,全部作品照分類排好。
// 平常收起來(不自己跳出來蓋內容);按 ✕ 之後 7 天不再出現。
// 連結一樣寫在 HTML 裡,爬蟲看得到。頁面裡放 .bfk-nophone 就不顯示(播放器之類的頁)。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const createBrandFooter = require('..');

const brand = { name: '切版職人', home: 'https://jeffrey0117.github.io/' };
const works = [
  { name: 'Pipee', url: 'https://pipee.tw/', icon: 'https://pipee.tw/i.png', dock: true },
  { name: 'takeENGLISH', desc: '這句英文怎麼說', url: 'https://phrase.pipee.tw/', group: '學英文', dock: true },
  { name: 'tunebox', url: 'https://tunebox.example/', group: '小玩具' },
  { name: 'ReelScript', url: 'https://reelscript.example/', group: '學英文' },
  { name: '壞的', url: 'javascript:alert(1)', group: '小玩具' },
];
const html = (currentUrl) => createBrandFooter({ brand, owner: { name: '切版職人', works } }).ownerCard({ currentUrl });
const phoneOf = (h) => h.slice(h.indexOf('<div class="bfk-phone"'));

test('the card comes with a floating phone, collapsed by default', () => {
  const phone = phoneOf(html());
  assert.match(phone, /^<div class="bfk-phone"/);
  assert.match(phone, /<details class="bfk-phone-box">/, 'not <details open>');
  assert.match(phone, /<summary class="bfk-phone-fab" aria-label="切版職人的作品">/);
});

test('the phone lists every safe work: ungrouped first, then a section per group', () => {
  const phone = phoneOf(html());
  const at = (s) => phone.indexOf(s);
  for (const s of ['>Pipee<', '>學英文<', '>takeENGLISH<', '>ReelScript<', '>小玩具<', '>tunebox<']) assert.ok(at(s) > 0, s);
  assert.ok(at('>Pipee<') < at('>學英文<') && at('>學英文<') < at('>takeENGLISH<'));
  assert.ok(at('>ReelScript<') < at('>小玩具<'));
  assert.doesNotMatch(phone, /javascript:/);
  assert.match(phone, /<a href="https:\/\/reelscript\.example\/" target="_blank" rel="noopener"/);
});

test('the phone has a close button, a link to the project site and remembers closing for 7 days', () => {
  const phone = phoneOf(html());
  assert.match(phone, /<button type="button" class="bfk-phone-close" aria-label="關閉,7 天內不再顯示">/);
  assert.match(phone, /<a class="bfk-phone-about" href="https:\/\/jeffrey0117\.github\.io\/"/);
  assert.match(phone, /<script>[^]*localStorage[^]*7 \* 864e5[^]*<\/script>/);
});

test('the current site is marked in the phone', () => {
  assert.match(phoneOf(html('https://phrase.pipee.tw/x')), /<li class="bfk-phone-app is-current"><a href="https:\/\/phrase\.pipee\.tw\/"/);
});

test('css floats the phone and hides it on pages that opt out', () => {
  const css = createBrandFooter({ brand, owner: { name: '切版職人', works } }).css();
  assert.match(css, /\.bfk-phone\{position:fixed/);
  assert.match(css, /:root:has\(\.bfk-nophone\) \.bfk-phone\{display:none\}/);
});

test('the dock shows only the works marked dock, flat, then a help icon to the project site', () => {
  const h = html();
  const dock = h.slice(0, h.indexOf('<div class="bfk-phone"'));
  assert.match(dock, />Pipee</);
  assert.match(dock, />takeENGLISH</);
  assert.doesNotMatch(dock, /tunebox|ReelScript|bfk-dock-stack/);
  assert.match(dock, /<li class="bfk-dock-item bfk-dock-help"><a href="https:\/\/jeffrey0117\.github\.io\/"[^>]*><span class="bfk-dock-icon" aria-hidden="true">\?<\/span>/);
});

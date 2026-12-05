'use strict';
// 假手機:右下角一個小手機圖示,點了展開成手機桌面,全部作品照分類排好。
// 平常收起來(不自己跳出來蓋內容);✕ 只是收起來,$ 按鈕一直在,按過的人之後不再晃。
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
  assert.match(phone, /<summary class="bfk-phone-fab"/);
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

test('✕ only folds the phone away: the $ button stays, and it stops nudging after that', () => {
  const phone = phoneOf(html());
  assert.match(phone, /<button type="button" class="bfk-phone-close" aria-label="收起">/);
  assert.match(phone, /<a class="bfk-phone-about" href="https:\/\/jeffrey0117\.github\.io\/"/);
  const script = /<script>([^]*?)<\/script>/.exec(phone)[1];
  assert.match(script, /removeAttribute\('open'\)/, 'closing folds the phone');
  assert.match(script, /classList\.add\('bfk-phone-quiet'\)/, 'remembered visitors get no nudge');
  assert.doesNotMatch(script, /hidden/, 'the button never disappears');
  const css = createBrandFooter({ brand, owner: { name: '切版職人', works } }).css();
  assert.match(css, /\.bfk-phone-quiet \.bfk-phone-fab\{animation:none\}/);
  assert.doesNotMatch(css, /\.bfk-phone\[hidden\]/);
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

test('the button is a $ pill asking how this site makes money', () => {
  const phone = phoneOf(html());
  assert.match(phone, /<summary class="bfk-phone-fab" aria-label="這站怎麼賺錢？"><svg[^]*?<\/svg><span class="bfk-phone-fab-text">這站怎麼賺錢？<\/span><\/summary>/);
});

test('the phone opens with a revenue widget: a six-digit figure under mosaic, how many apps, this site is one', () => {
  const safe = 4; // 壞的那個不算
  const phone = phoneOf(html('https://phrase.pipee.tw/'));
  const widget = /<div class="bfk-phone-widget">([^]*?)<\/div><ul|<div class="bfk-phone-widget">([^]*?)<\/div><section/.exec(phone);
  assert.ok(widget, 'widget sits at the top of the screen');
  const w = widget[0];
  assert.match(w, /收益/);
  assert.match(w, /本月/);
  const money = /<p class="bfk-phone-money"[^>]*>([^]*?)<\/p>/.exec(w)[1];
  assert.equal((money.match(/<i><\/i>/g) || []).length, 6, 'six mosaic digits');
  assert.doesNotMatch(money, /\d/, 'no real number hides behind the mosaic');
  assert.match(w, /<svg[^>]*class="bfk-phone-spark"/);
  assert.match(w, new RegExp(`一個人做了 ${safe} 個 App<span>・這站是其中一個</span>`));
  assert.doesNotMatch(phoneOf(html('https://elsewhere.example/')), /這站是其中一個/);
  assert.match(phoneOf(html()), /class="bfk-phone-about"[^>]*>看我怎麼做到 →<\/a>/);
});

test('the status bar looks like a phone: time, signal and battery', () => {
  const phone = phoneOf(html());
  assert.match(phone, /class="bfk-phone-status"[^>]*><svg/);
  const css = createBrandFooter({ brand, owner: { name: '切版職人', works } }).css();
  assert.match(css, /\.bfk-phone-money i\{[^}]*repeating-conic-gradient/);
});

test('with owner.school, 看我怎麼做到 goes to the school and says which site it came from', () => {
  const school = 'https://classroo.tw/codecat2026';
  const make = (currentUrl, s = school) =>
    phoneOf(createBrandFooter({ brand, owner: { name: '切版職人', works, school: s } }).ownerCard({ currentUrl }));
  assert.match(make('https://www.shop.example/a?b=1'), /class="bfk-phone-about" href="https:\/\/classroo\.tw\/codecat2026\?from=shop\.example"/);
  assert.match(make('not a url'), /class="bfk-phone-about" href="https:\/\/classroo\.tw\/codecat2026"/);
  assert.match(make(undefined), /class="bfk-phone-about" href="https:\/\/classroo\.tw\/codecat2026"/);
  assert.match(make('https://shop.example/', 'https://x.tw/s?ref=1'), /href="https:\/\/x\.tw\/s\?ref=1&amp;from=shop\.example"/);
  assert.match(make('https://shop.example/', 'javascript:alert(1)'), /class="bfk-phone-about" href="https:\/\/jeffrey0117\.github\.io\/"/);
});

test('css nudges the pill once after a few seconds and shrinks it to a circle on phones', () => {
  const css = createBrandFooter({ brand, owner: { name: '切版職人', works } }).css();
  assert.match(css, /animation:bfk-phone-nudge [^;]*8s 1/);
  assert.match(css, /@media \(max-width:420px\)\{[^\n]*\.bfk-phone-fab-text\{display:none\}/);
});

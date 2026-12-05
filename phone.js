'use strict';

/**
 * 假手機:右下角一個小手機圖示,點了展開成手機桌面,全部作品照分類排好,
 * 最底下一行「這是誰做的?」連到作品站。像一個廣告版位,但放的是自己的作品。
 *
 * - 平常收起來,不自己跳出來蓋內容(使用者會煩,Google 也扣分)。
 * - 開關用 <details>,不靠 JS;✕ 只是收起來,$ 按鈕一直在;按過 ✕ 的人之後不再晃(記在 localStorage)。
 * - 連結一樣寫在 HTML 裡,爬蟲看得到。圖片 lazy,沒打開不會載。
 * - 頁面裡放一個 .bfk-nophone 就不顯示(播放器之類右下角有控制的頁)。
 */

const { escapeHtml, isSafeUrl, sameHost } = require('./util');

const QUIET_KEY = 'bfk-phone-quiet';

const FAB_TEXT = '這站怎麼賺錢？';
const DOLLAR_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 2v20"/><path d="M17 6.5c-.8-1.4-2.6-2.5-5-2.5-2.8 0-5 1.5-5 3.8 0 5.2 10 2.6 10 8.3 0 2.3-2.2 3.9-5 3.9-2.6 0-4.4-1.1-5.2-2.7"/></svg>';

/** works → { loose: 沒分類的, groups: [{ name, works }] },分類照第一次出現的順序。 */
function splitGroups(works) {
  const loose = [];
  const groups = [];
  for (const work of works) {
    const name = typeof work.group === 'string' ? work.group.trim() : '';
    if (!name) { loose.push(work); continue; }
    const found = groups.find((g) => g.name === name);
    if (found) found.works.push(work);
    else groups.push({ name, works: [work] });
  }
  return { loose, groups };
}

function renderApp(work, prefix, currentUrl) {
  const current = Boolean(currentUrl && sameHost(work.url, currentUrl));
  const label = work.desc ? `${work.name}：${work.desc}` : work.name;
  const icon = isSafeUrl(work.icon)
    ? `<span class="${prefix}-phone-icon"><img src="${escapeHtml(work.icon)}" alt="" width="50" height="50" loading="lazy"></span>`
    : `<span class="${prefix}-phone-icon" aria-hidden="true">${escapeHtml(Array.from(String(work.name))[0] || '')}</span>`;
  return (
    `<li class="${prefix}-phone-app${current ? ' is-current' : ''}">` +
    `<a href="${escapeHtml(work.url)}" target="_blank" rel="noopener" title="${escapeHtml(label)}"${current ? ' aria-current="page"' : ''}>` +
    `${icon}<span class="${prefix}-phone-name">${escapeHtml(work.name)}</span></a></li>`
  );
}

function renderApps(works, prefix, currentUrl) {
  return `<ul class="${prefix}-phone-apps">${works.map((w) => renderApp(w, prefix, currentUrl)).join('')}</ul>`;
}

function phoneScript(prefix) {
  // ✕ = 收起手機;記住這個人按過,之後按鈕不再晃
  const quiet = `${prefix}-phone-quiet`;
  return (
    '<script>(function(){var r=document.currentScript&&document.currentScript.parentNode;if(!r)return;' +
    `var k='${QUIET_KEY}';try{if(localStorage.getItem(k))r.classList.add('${quiet}')}catch(e){}` +
    `var d=r.querySelector('details'),b=r.querySelector('.${prefix}-phone-close');` +
    "if(b)b.addEventListener('click',function(){if(d)d.removeAttribute('open');" +
    `r.classList.add('${quiet}');try{localStorage.setItem(k,'1')}catch(e){}})})();</script>`
  );
}

/**
 * 「看我怎麼做到」連去哪:有 owner.school(社群/課程頁)就連那裡,並帶上 ?from=這站的網域,
 * 那邊才能依來源換第一張圖;沒有就連作品站(opts.home)。
 */
function aboutUrl(school, home, currentUrl) {
  if (!isSafeUrl(school)) return isSafeUrl(home) ? home : null;
  let host = '';
  try {
    host = new URL(currentUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch (e) {
    host = '';
  }
  if (!host) return school;
  const url = new URL(school);
  url.searchParams.set('from', host);
  return url.toString();
}

/**
 * @param {object} owner  { name, works: [{ name, desc?, url, icon?, group? }], school? }
 * @param {object} opts   { prefix, home, currentUrl? }
 */
function renderPhone(owner, opts) {
  const prefix = opts.prefix;
  const works = owner.works.filter((w) => w && typeof w.name === 'string' && w.name && isSafeUrl(w.url));
  if (!works.length) return '';
  const { loose, groups } = splitGroups(works);
  const screen =
    (loose.length ? renderApps(loose, prefix, opts.currentUrl) : '') +
    groups
      .map((g) => `<section><h4 class="${prefix}-phone-group">${escapeHtml(g.name)}</h4>${renderApps(g.works, prefix, opts.currentUrl)}</section>`)
      .join('');
  const here = Boolean(opts.currentUrl && works.some((w) => sameHost(w.url, opts.currentUrl)));
  const banner =
    `<p class="${prefix}-phone-banner"><strong>一個人做了 ${works.length} 個 App</strong>` +
    (here ? '<span>這站是其中一個</span>' : '') + '</p>';
  const aboutHref = aboutUrl(owner.school, opts.home, opts.currentUrl);
  const about = aboutHref
    ? `<a class="${prefix}-phone-about" href="${escapeHtml(aboutHref)}" target="_blank" rel="noopener">看我怎麼做到 →</a>`
    : '';
  return (
    `<div class="${prefix}-phone">` +
    `<details class="${prefix}-phone-box">` +
    `<summary class="${prefix}-phone-fab" aria-label="${FAB_TEXT}">${DOLLAR_SVG}<span class="${prefix}-phone-fab-text">${FAB_TEXT}</span></summary>` +
    `<div class="${prefix}-phone-device">` +
    `<div class="${prefix}-phone-bar"><span>9:41</span><strong class="${prefix}-phone-owner">${escapeHtml(owner.name)}</strong>` +
    `<button type="button" class="${prefix}-phone-close" aria-label="收起">✕</button></div>` +
    `<div class="${prefix}-phone-screen">${banner}${screen}</div>${about}</div>` +
    '</details>' +
    phoneScript(prefix) +
    '</div>'
  );
}

/** 手機長得像手機,不跟網站配色(深色外框、深色桌布),各站一樣。 */
function phoneCss(p) {
  return `
.${p}-phone{position:fixed;right:20px;bottom:20px;z-index:2147483000;text-align:left;font-size:14px;line-height:1.4}
:root:has(.${p}-nophone) .${p}-phone{display:none}
.${p}-phone-fab{display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 14px;border-radius:999px;background:#111;color:#fff;font-size:14px;font-weight:700;white-space:nowrap;box-shadow:0 8px 24px -6px rgba(0,0,0,.45);cursor:pointer;list-style:none;transition:transform .15s;animation:${p}-phone-nudge .7s ease-in-out 8s 1}
@keyframes ${p}-phone-nudge{0%,100%{transform:none}20%{transform:rotate(-6deg) scale(1.06)}40%{transform:rotate(5deg) scale(1.06)}60%{transform:rotate(-3deg)}80%{transform:rotate(2deg)}}
.${p}-phone-box[open] .${p}-phone-fab,.${p}-phone-quiet .${p}-phone-fab{animation:none}
.${p}-phone-fab::-webkit-details-marker{display:none}
.${p}-phone-fab:hover{transform:scale(1.06)}
.${p}-phone-fab svg{flex:none;width:20px;height:20px;color:#ffd60a}
.${p}-phone-device{position:absolute;right:0;bottom:64px;box-sizing:border-box;display:flex;flex-direction:column;width:300px;height:min(600px,calc(100vh - 110px));padding:14px 12px 12px;border:9px solid #111;border-radius:42px;background:linear-gradient(160deg,#1f2937,#0b1020 60%,#111827);color:#fff;box-shadow:0 24px 60px -12px rgba(0,0,0,.55);animation:${p}-phone-in .18s ease-out}
@keyframes ${p}-phone-in{from{opacity:0;transform:translateY(10px) scale(.97)}}
.${p}-phone-bar{display:flex;align-items:center;justify-content:space-between;padding:0 8px 10px;font-size:12px}
.${p}-phone-owner{font-size:13px}
.${p}-phone-close{width:24px;height:24px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:12px;line-height:24px;cursor:pointer}
.${p}-phone-close:hover{background:rgba(255,255,255,.26)}
.${p}-phone-screen{flex:1;overflow-y:auto;padding:4px 2px;scrollbar-width:none}
.${p}-phone-screen::-webkit-scrollbar{display:none}
.${p}-phone-apps{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 4px;margin:0 0 14px;padding:0;list-style:none}
.${p}-phone-group{margin:6px 6px 8px;font-size:11px;font-weight:700;letter-spacing:.04em;color:rgba(255,255,255,.6)}
.${p}-phone-app a{display:flex;flex-direction:column;align-items:center;gap:5px;color:#fff;text-decoration:none}
.${p}-phone-icon{display:flex;align-items:center;justify-content:center;width:50px;height:50px;overflow:hidden;border-radius:13px;background:rgba(255,255,255,.14);font-size:20px;font-weight:800;transition:transform .12s}
.${p}-phone-icon img{width:100%;height:100%;object-fit:contain}
.${p}-phone-app a:hover .${p}-phone-icon{transform:scale(1.08)}
.${p}-phone-name{max-width:64px;overflow:hidden;font-size:10.5px;white-space:nowrap;text-overflow:ellipsis;color:rgba(255,255,255,.9)}
.${p}-phone-app.is-current .${p}-phone-name{font-weight:700}
.${p}-phone-banner{margin:0 4px 14px;padding:12px 14px;border-radius:16px;background:rgba(255,214,10,.14)}
.${p}-phone-banner strong{display:block;font-size:15px;color:#ffd60a}
.${p}-phone-banner span{display:block;margin-top:2px;font-size:12px;color:rgba(255,255,255,.75)}
.${p}-phone-about{display:block;margin-top:8px;padding:11px;border-radius:16px;background:rgba(255,255,255,.14);color:#fff;font-size:13px;font-weight:700;text-align:center;text-decoration:none}
.${p}-phone-about:hover{background:rgba(255,255,255,.22)}
@media (max-width:420px){.${p}-phone{right:12px;bottom:12px}.${p}-phone-fab-text{display:none}.${p}-phone-fab{width:48px;padding:0;justify-content:center}.${p}-phone-device{width:calc(100vw - 24px);max-width:300px}}
@media (prefers-reduced-motion:reduce){.${p}-phone-device,.${p}-phone-fab{animation:none}}
`.trim();
}

module.exports = { renderPhone, phoneCss, splitGroups };

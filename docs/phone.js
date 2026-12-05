/* brand-footer-kit 0.12.0 假手機(瀏覽器版)。自動產生,別手改:改 phone.js 後跑 npm run build:browser */
(function () {
var defs = {}; var cache = {};
function req(name) {
  name = name.replace(/^\.\//, '');
  if (cache[name]) return cache[name].exports;
  var module = { exports: {} }; cache[name] = module;
  defs[name](module, module.exports, req);
  return module.exports;
}
defs["util"] = function (module, exports, require) {
'use strict';

// footer 和站長卡共用的小工具。

/** HTML escape。品牌名、文案都可能含 & < > "，不 escape 會壞版或開 XSS。 */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 只放行 http / https 的絕對網址。
 * 擋 `javascript:`、`data:` 這類；相對路徑也擋掉——站群連結一定是跨站的，
 * 出現相對路徑通常代表資料填錯，安靜吃掉比連到錯的地方好。
 */
function isSafeUrl(url) {
  if (typeof url !== 'string' || url === '') return false;
  try {
    const protocol = new URL(url).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch (_) {
    return false;
  }
}

/** 兩個網址是不是同一個站（只看 host，忽略 www、路徑、協定）。 */
function sameHost(a, b) {
  try {
    const strip = (h) => h.replace(/^www\./, '').toLowerCase();
    return strip(new URL(a).host) === strip(new URL(b).host);
  } catch (_) {
    return false;
  }
}

module.exports = { escapeHtml, isSafeUrl, sameHost };

};
defs["phone"] = function (module, exports, require) {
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

// 狀態列右邊:訊號 + 電池,看起來才像手機
const STATUS_SVG =
  '<svg viewBox="0 0 18 10" width="18" height="10" fill="currentColor" aria-hidden="true">' +
  '<rect x="0" y="7" width="3" height="3" rx=".6"/><rect x="5" y="5" width="3" height="5" rx=".6"/>' +
  '<rect x="10" y="2.5" width="3" height="7.5" rx=".6"/><rect x="15" y="0" width="3" height="10" rx=".6"/></svg>' +
  '<svg viewBox="0 0 26 12" width="24" height="11" fill="none" aria-hidden="true">' +
  '<rect x=".5" y=".5" width="22" height="11" rx="3" stroke="currentColor" opacity=".5"/>' +
  '<rect x="2" y="2" width="17" height="8" rx="1.6" fill="currentColor"/><rect x="24" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5"/></svg>';

// 收益走勢:一條一路往上的線(示意,不是真的資料)
const SPARK_SVG =
  '<svg class="{p}-phone-spark" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="M0 28 L12 25 L22 27 L34 20 L46 22 L58 15 L70 17 L82 10 L94 12 L106 5 L120 2 L120 32 L0 32 Z" fill="rgba(52,211,153,.18)"/>' +
  '<path d="M0 28 L12 25 L22 27 L34 20 L46 22 L58 15 L70 17 L82 10 L94 12 L106 5 L120 2" fill="none" stroke="#34d399" stroke-width="2" stroke-linejoin="round"/></svg>';

/**
 * 最上面的收益小工具:數字模糊處理,讓人覺得在偷看站長的收益面板;整塊可以點(連到社群頁)。
 * 模糊的是佔位數字 888,888,不是真的收益。
 */
const WIDGET_FOOT = '靠 vibe coding 賺錢，打造自己的品牌';

function renderWidget(prefix, href) {
  const body =
    `<div class="${prefix}-phone-widget-head"><span>收益</span><span>本月</span></div>` +
    `<p class="${prefix}-phone-money" aria-label="收益(模糊處理)">NT$ <span class="${prefix}-phone-blur" aria-hidden="true">888,888</span></p>` +
    SPARK_SVG.replace('{p}', prefix) +
    `<p class="${prefix}-phone-widget-foot">${WIDGET_FOOT}</p>`;
  return href
    ? `<a class="${prefix}-phone-widget" href="${escapeHtml(href)}" target="_blank" rel="noopener">${body}</a>`
    : `<div class="${prefix}-phone-widget">${body}</div>`;
}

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
  const aboutHref = aboutUrl(owner.school, opts.home, opts.currentUrl);
  const banner = renderWidget(prefix, aboutHref);
  const about = aboutHref
    ? `<a class="${prefix}-phone-about" href="${escapeHtml(aboutHref)}" target="_blank" rel="noopener">看我怎麼做到 →</a>`
    : '';
  return (
    `<div class="${prefix}-phone">` +
    `<details class="${prefix}-phone-box">` +
    `<summary class="${prefix}-phone-fab" aria-label="${FAB_TEXT}">${DOLLAR_SVG}<span class="${prefix}-phone-fab-text">${FAB_TEXT}</span></summary>` +
    `<div class="${prefix}-phone-device">` +
    `<div class="${prefix}-phone-bar"><span>9:41</span><strong class="${prefix}-phone-owner">${escapeHtml(owner.name)}</strong>` +
    `<span class="${prefix}-phone-status">${STATUS_SVG}<button type="button" class="${prefix}-phone-close" aria-label="收起">✕</button></span></div>` +
    `<div class="${prefix}-phone-screen">${banner}${screen}</div>${about}</div>` +
    '</details>' +
    phoneScript(prefix) +
    '</div>'
  );
}

/** 手機長得像手機,不跟網站配色(深色外框、深色桌布),各站一樣。 */
function phoneCss(p) {
  return `
.${p}-phone{position:fixed;right:20px;bottom:20px;z-index:2147483000;text-align:left;font-size:14px;line-height:1.4;font-family:system-ui,-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif}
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
.${p}-phone-status{display:flex;align-items:center;gap:6px}
.${p}-phone-widget{display:block;margin:0 4px 16px;padding:12px 14px 10px;border-radius:20px;background:linear-gradient(150deg,rgba(255,255,255,.16),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.1);color:#fff;text-decoration:none;transition:transform .15s,background .15s}
a.${p}-phone-widget:hover{transform:scale(1.02);background:linear-gradient(150deg,rgba(255,255,255,.22),rgba(255,255,255,.09))}
.${p}-phone-widget-head{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:rgba(255,255,255,.6)}
.${p}-phone-widget-head span:first-child{color:#34d399}
.${p}-phone-money{margin:6px 0 4px;font-size:26px;font-weight:800;line-height:1.1;color:#fff;font-variant-numeric:tabular-nums}
.${p}-phone-blur{display:inline-block;filter:blur(4px);user-select:none}
.${p}-phone-spark{display:block;width:100%;height:30px;margin:2px 0 6px}
.${p}-phone-widget-foot{margin:0;font-size:12px;font-weight:700;color:#ffd60a;white-space:nowrap}
.${p}-phone-about{display:block;margin-top:8px;padding:11px;border-radius:16px;background:rgba(255,255,255,.14);color:#fff;font-size:13px;font-weight:700;text-align:center;text-decoration:none}
.${p}-phone-about:hover{background:rgba(255,255,255,.22)}
@media (max-width:420px){.${p}-phone{right:12px;bottom:12px}.${p}-phone-fab-text{display:none}.${p}-phone-fab{width:48px;padding:0;justify-content:center}.${p}-phone-device{width:calc(100vw - 24px);max-width:300px}}
@media (prefers-reduced-motion:reduce){.${p}-phone-device,.${p}-phone-fab{animation:none}}
`.trim();
}

module.exports = { renderPhone, phoneCss, splitGroups };

};
var renderPhone = req('phone').renderPhone;
  var phoneCss = req('phone').phoneCss;
  var me = document.currentScript || {};
  var data = me.dataset || {};
  var prefix = /^[a-z][a-z0-9-]*$/.test(data.prefix || '') ? data.prefix : 'bfk';
  var brandUrl = data.brand || 'https://jeffrey0117.github.io/brand.json';
  if (window.__bfkPhoneMounted) return;
  window.__bfkPhoneMounted = true;

  function mount(b) {
    var owner = b && b.owner;
    if (!owner || !Array.isArray(owner.works)) return;
    var html = renderPhone(owner, { prefix: prefix, home: b.brand && b.brand.home, currentUrl: location.href });
    if (!html) return;
    // 舊版內嵌的手機(還沒更新 kit 的站)先拿掉,換成最新的
    var old = document.querySelector('.' + prefix + '-phone');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var style = document.createElement('style');
    style.textContent = phoneCss(prefix);
    document.head.appendChild(style);
    document.body.insertAdjacentHTML('beforeend', html);
    // insertAdjacentHTML 不會執行裡面的 <script>(✕ 收起來那段),重建一次讓它跑
    var root = document.querySelector('.' + prefix + '-phone');
    if (!root) return;
    var scripts = root.querySelectorAll('script');
    for (var i = 0; i < scripts.length; i++) {
      var s = document.createElement('script');
      s.textContent = scripts[i].textContent;
      scripts[i].parentNode.replaceChild(s, scripts[i]);
    }
  }

  fetch(brandUrl)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { mount(b); });
      } else {
        mount(b);
      }
    })
    .catch(function () {});
})();

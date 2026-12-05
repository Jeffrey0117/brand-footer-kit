'use strict';

/**
 * 作品 Dock:一排作品圖示,像 macOS 底下那條。滑過圖示放大、跳出介紹卡。
 *
 * owner.works 有東西時,站長卡就畫成這個。一樣回傳字串、伺服器端寫進 HTML,
 * 每個作品都是真的 <a href>,爬蟲看得到。
 * 本站留在 Dock 裡、底下一個小點(像正在開的 app),不拿掉。
 * 手機沒有「滑過」:圖示底下直接寫名字,點了就進站。
 */

const { escapeHtml, isSafeUrl, sameHost } = require('./util');

function displayUrl(url) {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function renderIcon(work, prefix) {
  if (isSafeUrl(work.icon)) {
    return `<span class="${prefix}-dock-icon"><img src="${escapeHtml(work.icon)}" alt="" width="48" height="48" loading="lazy"></span>`;
  }
  const initial = Array.from(String(work.name))[0] || '';
  return `<span class="${prefix}-dock-icon" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

function renderWork(work, prefix, currentUrl) {
  const current = Boolean(currentUrl && sameHost(work.url, currentUrl));
  const label = work.desc ? `${work.name}：${work.desc}` : work.name;
  return (
    `<li class="${prefix}-dock-item${current ? ' is-current' : ''}">` +
    `<a href="${escapeHtml(work.url)}" target="_blank" rel="noopener" aria-label="${escapeHtml(label)}"` +
    `${current ? ' aria-current="page"' : ''}>` +
    renderIcon(work, prefix) +
    `<span class="${prefix}-dock-name">${escapeHtml(work.name)}</span>` +
    `<span class="${prefix}-dock-tip"><strong>${escapeHtml(work.name)}</strong>` +
    (work.desc ? `<span>${escapeHtml(work.desc)}</span>` : '') +
    `<span class="${prefix}-dock-url">${escapeHtml(displayUrl(work.url))}</span></span>` +
    '</a></li>'
  );
}

/**
 * @param {object} owner  { name, works: [{ name, desc?, url, icon? }] }
 * @param {object} opts   { prefix, home, currentUrl? }
 */
function renderDock(owner, opts) {
  const prefix = opts.prefix;
  const works = owner.works.filter((w) => w && typeof w.name === 'string' && w.name && isSafeUrl(w.url));
  if (!works.length) return '';
  const title = `${owner.name}的作品`;
  // Dock 只放精選(dock: true);都沒標就放沒分類的;全部作品交給假手機
  const marked = works.filter((w) => w.dock === true);
  const loose = works.filter((w) => !w.group);
  const featured = marked.length ? marked : loose.length ? loose : works;
  const items = featured.map((w) => renderWork(w, prefix, opts.currentUrl)).join('') + renderHelp(prefix, opts.home);
  // 圖示多了縮小一點,維持一排(Mac 的 Dock 也是滿了就縮)
  const many = featured.length + 1 > MANY;
  return (
    `<aside class="${prefix}-owner ${prefix}-owner-dock" aria-label="${escapeHtml(title)}">` +
    (isSafeUrl(opts.home)
      ? `<a class="${prefix}-dock-title" href="${escapeHtml(opts.home)}" target="_blank" rel="noopener">${escapeHtml(title)}</a>`
      : `<span class="${prefix}-dock-title">${escapeHtml(title)}</span>`) +
    `<ul class="${prefix}-dock${many ? ` ${prefix}-dock-many` : ""}">${items}</ul>` +
    '</aside>'
  );
}

const MANY = 14;

/** 最後一格「?」:這是誰做的?→ 作品站(全部作品和故事) */
function renderHelp(prefix, home) {
  if (!isSafeUrl(home)) return '';
  const q = '這是誰做的？';
  return (
    `<li class="${prefix}-dock-item ${prefix}-dock-help"><a href="${escapeHtml(home)}" target="_blank" rel="noopener" aria-label="${q}">` +
    `<span class="${prefix}-dock-icon" aria-hidden="true">?</span>` +
    `<span class="${prefix}-dock-name">${q}</span>` +
    `<span class="${prefix}-dock-tip"><strong>${q}</strong><span>切版職人的全部作品和故事</span>` +
    `<span class="${prefix}-dock-url">${escapeHtml(displayUrl(home))}</span></span></a></li>`
  );
}

function hasWorks(owner) {
  return Boolean(owner && Array.isArray(owner.works) && owner.works.length);
}

/** 顏色一樣只吃 --bfk-* 變數,各站覆寫變數就換皮。 */
function dockCss(p) {
  return `
.${p}-owner-dock{max-width:none;padding:0;border:0;background:none;text-align:center}
.${p}-dock-title{display:block;width:fit-content;margin:0 auto 14px;font-size:13px;color:var(--${p}-muted);text-decoration:none}
a.${p}-dock-title:hover{color:var(--${p}-fg)}
.${p}-dock{display:inline-flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:8px;margin:0;padding:10px 14px 12px;list-style:none;border:1px solid var(--${p}-line);border-radius:22px;background:var(--${p}-card);box-shadow:0 10px 30px -12px rgba(0,0,0,.25)}
.${p}-dock-item{position:relative}
.${p}-dock-item>a{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--${p}-fg);text-decoration:none;outline:none}
.${p}-dock-icon{display:flex;align-items:center;justify-content:center;width:48px;height:48px;overflow:hidden;border-radius:12px;background:var(--${p}-line);color:var(--${p}-fg);font-size:20px;font-weight:800;transform-origin:50% 100%;transition:transform .18s cubic-bezier(.2,.8,.2,1)}
.${p}-dock-icon img{width:100%;height:100%;object-fit:contain}
.${p}-dock-help .${p}-dock-icon{background:var(--${p}-fg);color:var(--${p}-card);font-size:24px}
.${p}-dock-item.is-current::after{content:'';position:absolute;left:50%;bottom:-8px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--${p}-muted)}
.${p}-dock-name{display:none;max-width:64px;overflow:hidden;font-size:11px;white-space:nowrap;text-overflow:ellipsis;color:var(--${p}-muted)}
.${p}-dock-tip{position:absolute;bottom:calc(100% + 18px);left:50%;z-index:20;box-sizing:border-box;width:220px;padding:12px 14px;border:1px solid var(--${p}-line);border-radius:12px;background:var(--${p}-card);box-shadow:0 12px 32px -10px rgba(0,0,0,.35);font-size:13px;line-height:1.5;text-align:left;opacity:0;pointer-events:none;transform:translate(-50%,6px);transition:opacity .15s,transform .15s}
.${p}-dock-tip strong{display:block;font-size:15px}
.${p}-dock-tip span{display:block;color:var(--${p}-muted)}
.${p}-dock-tip .${p}-dock-url{margin-top:4px;color:var(--${p}-accent);word-break:break-all}
.${p}-dock-item:nth-child(-n+2) .${p}-dock-tip{left:0;transform:translate(0,6px)}
.${p}-dock-item:nth-last-child(-n+2) .${p}-dock-tip{left:auto;right:0;transform:translate(0,6px)}
.${p}-dock-many{gap:6px;padding:8px 12px 10px}
.${p}-dock-many .${p}-dock-icon{width:40px;height:40px;border-radius:10px;font-size:17px}
@media (hover:hover){
/* 放大和讓開都只用 transform:圖示的格子不動,滑鼠底下不會換人,才不會抖 */
.${p}-dock-item:hover{z-index:21}
.${p}-dock-item:hover .${p}-dock-icon{transform:translateY(-6px) scale(1.45)}
.${p}-dock-item:hover~.${p}-dock-item .${p}-dock-icon{transform:translateX(21px)}
.${p}-dock-item:has(~.${p}-dock-item:hover) .${p}-dock-icon{transform:translateX(-21px)}
.${p}-dock-item:hover+.${p}-dock-item .${p}-dock-icon{transform:translateX(16px) scale(1.2)}
.${p}-dock-item:has(+.${p}-dock-item:hover) .${p}-dock-icon{transform:translateX(-16px) scale(1.2)}
.${p}-dock-item:hover .${p}-dock-tip,.${p}-dock-item>a:focus-visible .${p}-dock-tip{opacity:1;transform:translate(-50%,0)}
.${p}-dock-item:nth-child(-n+2):hover .${p}-dock-tip,.${p}-dock-item:nth-last-child(-n+2):hover .${p}-dock-tip,.${p}-dock-item:nth-child(-n+2)>a:focus-visible .${p}-dock-tip,.${p}-dock-item:nth-last-child(-n+2)>a:focus-visible .${p}-dock-tip{transform:translate(0,0)}
.${p}-dock-item>a:focus-visible .${p}-dock-icon{transform:scale(1.3)}
}
@media (hover:none){
.${p}-dock{gap:10px 6px}
.${p}-dock-name{display:block}
.${p}-dock-tip{display:none}
}
@media (prefers-reduced-motion:reduce){.${p}-dock-item,.${p}-dock-icon,.${p}-dock-tip{transition:none}}
`.trim();
}

module.exports = { renderDock, dockCss, hasWorks };

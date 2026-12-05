'use strict';

/**
 * Dock 的分類堆疊(像 Mac Dock 右邊的「下載項目」):一個分類一個資料夾圖示,
 * 圖示是那一類前四個作品拼成的小格子。滑過(桌機)或點一下(手機)跳出整類的作品。
 *
 * 沒有 JS:面板一直在 HTML 裡(爬蟲看得到每個作品的連結),
 * 用 :hover 和 :focus-within 打開。圖示可以被 focus(tabindex),手機點了就開。
 */

const { escapeHtml, isSafeUrl, sameHost } = require('./util');

const MOSAIC = 4;

function miniIcon(work, cls) {
  if (isSafeUrl(work.icon)) {
    return `<span class="${cls}"><img src="${escapeHtml(work.icon)}" alt="" width="40" height="40" loading="lazy"></span>`;
  }
  const initial = Array.from(String(work.name))[0] || '';
  return `<span class="${cls}" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

function renderStackWork(work, prefix, currentUrl) {
  const current = Boolean(currentUrl && sameHost(work.url, currentUrl));
  const label = work.desc ? `${work.name}：${work.desc}` : work.name;
  return (
    `<li class="${prefix}-stack-work${current ? ' is-current' : ''}">` +
    `<a href="${escapeHtml(work.url)}" target="_blank" rel="noopener" title="${escapeHtml(label)}"` +
    `${current ? ' aria-current="page"' : ''}>` +
    miniIcon(work, `${prefix}-stack-work-icon`) +
    `<span class="${prefix}-stack-work-name">${escapeHtml(work.name)}</span>` +
    '</a></li>'
  );
}

/** @param {{ name: string, works: Array }} group */
function renderStack(group, prefix, currentUrl) {
  const current = Boolean(currentUrl && group.works.some((w) => sameHost(w.url, currentUrl)));
  const label = `${group.name}:${group.works.length} 個作品`;
  const mosaic = group.works.slice(0, MOSAIC).map((w) => miniIcon(w, `${prefix}-stack-tile`)).join('');
  return (
    `<li class="${prefix}-dock-item ${prefix}-dock-stack${current ? ' is-current' : ''}">` +
    `<span class="${prefix}-dock-icon ${prefix}-stack-icon" tabindex="0" role="button" aria-label="${escapeHtml(label)}">` +
    `${mosaic}</span>` +
    `<span class="${prefix}-dock-name">${escapeHtml(group.name)}</span>` +
    `<div class="${prefix}-stack-panel"><strong class="${prefix}-stack-title">${escapeHtml(group.name)}</strong>` +
    `<ul class="${prefix}-stack-grid">${group.works.map((w) => renderStackWork(w, prefix, currentUrl)).join('')}</ul>` +
    '</div></li>'
  );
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

function stackCss(p) {
  return `
.${p}-dock-sep{align-self:stretch;width:1px;margin:4px 4px 0;background:var(--${p}-line)}
.${p}-stack-icon{display:grid;grid-template-columns:1fr 1fr;gap:3px;box-sizing:border-box;padding:5px;cursor:pointer;outline:none}
.${p}-stack-tile{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;border-radius:4px;background:var(--${p}-card);color:var(--${p}-fg);font-size:10px;font-weight:800}
.${p}-stack-tile img{width:100%;height:100%;object-fit:contain}
.${p}-stack-panel{position:absolute;bottom:calc(100% + 18px);left:50%;z-index:20;box-sizing:border-box;width:312px;padding:12px;border:1px solid var(--${p}-line);border-radius:14px;background:var(--${p}-card);box-shadow:0 12px 32px -10px rgba(0,0,0,.35);text-align:left;opacity:0;visibility:hidden;pointer-events:none;transform:translate(-50%,6px);transition:opacity .15s,transform .15s,visibility 0s .15s}
.${p}-stack-panel::after{content:'';position:absolute;left:0;right:0;top:100%;height:24px}
.${p}-stack-title{display:block;margin:0 0 8px 4px;font-size:13px;color:var(--${p}-muted)}
.${p}-stack-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0;padding:0;list-style:none}
.${p}-stack-work a{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;border-radius:10px;color:var(--${p}-fg);text-decoration:none}
.${p}-stack-work a:hover,.${p}-stack-work a:focus-visible{background:var(--${p}-line);outline:none}
.${p}-stack-work-icon{display:flex;align-items:center;justify-content:center;width:40px;height:40px;overflow:hidden;border-radius:10px;background:var(--${p}-line);font-size:17px;font-weight:800}
.${p}-stack-work-icon img{width:100%;height:100%;object-fit:contain}
.${p}-stack-work-name{max-width:68px;overflow:hidden;font-size:11px;white-space:nowrap;text-overflow:ellipsis}
.${p}-stack-work.is-current .${p}-stack-work-name{font-weight:700}
.${p}-dock-stack:focus-within .${p}-stack-panel{opacity:1;visibility:visible;pointer-events:auto;transform:translate(-50%,0);transition-delay:0s}
.${p}-dock-stack:nth-last-child(-n+2) .${p}-stack-panel{left:auto;right:0;transform:translate(0,6px)}
.${p}-dock-stack:nth-last-child(-n+2):focus-within .${p}-stack-panel{transform:translate(0,0)}
@media (hover:hover){
.${p}-dock-stack:hover .${p}-stack-panel{opacity:1;visibility:visible;pointer-events:auto;transform:translate(-50%,0);transition-delay:0s}
.${p}-dock-stack:nth-last-child(-n+2):hover .${p}-stack-panel{transform:translate(0,0)}
}
@media (max-width:420px){.${p}-stack-panel{width:min(312px,calc(100vw - 24px))}}
`.trim();
}

module.exports = { renderStack, splitGroups, stackCss };

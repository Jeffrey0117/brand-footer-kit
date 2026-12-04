'use strict';

/**
 * 站長卡:側邊一張「這些站是誰做的、他還在做什麼」的卡。
 *
 * 站群的流量從哪個站進來都一樣,最後要流到站長真正在推的東西
 * (課程、接案、主力產品)。卡片上的網址直接印出來,看的人一眼知道會去哪。
 * 一樣回傳字串,建置期 / 伺服器端就寫進 HTML,爬蟲看得到。
 */

const { escapeHtml, isSafeUrl, sameHost } = require('./util');

/** https://pipee.tw/ → pipee.tw;https://a.b/c/ → a.b/c */
function displayUrl(url) {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function renderAvatar(owner, prefix) {
  if (isSafeUrl(owner.avatar)) {
    return `<img class="${prefix}-owner-avatar" src="${escapeHtml(owner.avatar)}" alt="" width="48" height="48" loading="lazy">`;
  }
  const initial = Array.from(String(owner.name))[0] || '';
  return `<span class="${prefix}-owner-avatar" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

/**
 * @param {object} owner  { name, bio?, avatar?, links: [{ label, url }] }
 * @param {object} opts   { prefix, currentUrl? } currentUrl 同站的連結不放(別推自己)
 */
function renderOwnerCard(owner, opts) {
  if (!owner || !owner.name) return '';
  const prefix = opts.prefix;
  const links = (Array.isArray(owner.links) ? owner.links : [])
    .filter((link) => link && link.label && isSafeUrl(link.url))
    .filter((link) => !(opts.currentUrl && sameHost(link.url, opts.currentUrl)));

  const linksHtml = links
    .map((link) =>
      `<li><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener">` +
      `<span class="${prefix}-owner-label">${escapeHtml(link.label)}</span>` +
      `<span class="${prefix}-owner-url">${escapeHtml(displayUrl(link.url))}</span>` +
      '</a></li>')
    .join('');

  return (
    `<aside class="${prefix}-owner" aria-label="站長">` +
    `<div class="${prefix}-owner-head">${renderAvatar(owner, prefix)}` +
    `<strong class="${prefix}-owner-name">${escapeHtml(owner.name)}</strong></div>` +
    (owner.bio ? `<p class="${prefix}-owner-bio">${escapeHtml(owner.bio)}</p>` : '') +
    (linksHtml ? `<ul class="${prefix}-owner-links">${linksHtml}</ul>` : '') +
    '</aside>'
  );
}

/** 顏色沿用 footer 的 CSS 變數,深色模式一樣只覆寫變數。 */
function ownerCss(p) {
  return `
.${p}-owner{box-sizing:border-box;max-width:360px;padding:18px 20px;border:1px solid var(--${p}-line);border-radius:12px;background:var(--${p}-card);color:var(--${p}-fg);font-size:14px;line-height:1.6;text-align:left}
.${p}-owner-head{display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--${p}-line)}
.${p}-owner-avatar{flex:none;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;object-fit:cover;background:var(--${p}-line);color:var(--${p}-fg);font-size:20px;font-weight:700}
.${p}-owner-name{font-size:18px;font-weight:800}
.${p}-owner-bio{margin:12px 0 0;color:var(--${p}-muted)}
.${p}-owner-links{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:12px}
.${p}-owner-links a{display:block;text-decoration:none;color:var(--${p}-fg)}
.${p}-owner-label{display:block;font-weight:600}
.${p}-owner-url{display:block;color:var(--${p}-accent);font-size:13px;word-break:break-all}
.${p}-owner-links a:hover .${p}-owner-url{text-decoration:underline}
`.trim();
}

module.exports = { renderOwnerCard, ownerCss, displayUrl };

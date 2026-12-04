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

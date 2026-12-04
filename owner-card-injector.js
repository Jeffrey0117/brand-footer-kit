'use strict';

/**
 * 伺服器直接送 HTML 的站(Express、Fastify、純 node)用這個:頁面裡放
 * `<!--owner-card-->`,送出前 inject() 一下就有站長卡。
 *
 * - 一開始就用 fallback 渲染,第一個請求也有卡
 * - 背景每 refreshMs(預設 10 分鐘)去拿一次清單;拿不到就留著現在的
 * - 計時器 unref,不會讓程序關不掉;stop() 停掉
 */

const { createBrandSource } = require('./brand-source');

const PLACEHOLDER = '<!--owner-card-->';
const DEFAULT_REFRESH_MS = 10 * 60 * 1000;

/**
 * @param {object} options
 * @param {string} options.url          清單網址(brand.json)
 * @param {object} options.fallback     內建清單 { brand, owner, tools }
 * @param {string} [options.currentUrl] 本站網址,同站那行不放
 * @param {string} [options.css]        接在 kit css 後面的樣式(只覆寫 --bfk-* 變數)
 * @param {number} [options.refreshMs]
 * @param {Function} [options.fetchImpl]
 * @returns {{ html: () => string, inject: (page: string) => string, stop: () => void }}
 */
function startOwnerCard(options) {
  const opts = options || {};
  if (!opts.fallback) throw new Error('brand-footer-kit: startOwnerCard 需要 fallback 清單');
  // 延遲 require,避免和 index.js 互相引用
  const { createBrandFooter } = require('./index');
  const source = createBrandSource(opts.url, { fallback: opts.fallback, fetchImpl: opts.fetchImpl, ttlMs: 0 });

  function render(data) {
    try {
      const footer = createBrandFooter(data);
      const card = footer.ownerCard({ currentUrl: opts.currentUrl });
      return card ? `<style>${footer.css()}${opts.css || ''}</style>${card}` : '';
    } catch (_) {
      return '';
    }
  }

  let current = render(opts.fallback);
  const refresh = () => {
    source.get().then((data) => {
      const next = render(data);
      if (next) current = next;
    }, () => {});
  };
  refresh();
  const timer = setInterval(refresh, opts.refreshMs || DEFAULT_REFRESH_MS);
  if (typeof timer.unref === 'function') timer.unref();

  return {
    html: () => current,
    inject: (page) => String(page).replace(PLACEHOLDER, () => current),
    stop: () => clearInterval(timer),
  };
}

module.exports = { startOwnerCard, PLACEHOLDER };

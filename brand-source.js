'use strict';

/**
 * 「改一份,全站更新」:站群清單放在一個公開網址(例如作品站的 brand.json),
 * 各站在**伺服器端 / 建置期**來拿,渲染進 HTML。
 *
 * ⚠️ 只在 Node 端用。瀏覽器端 fetch 再塞 DOM,爬蟲看不到,SEO 價值歸零
 *    (kit-checks.json 的 client-side-tools-fetch 會抓)。
 *
 * 韌性:拿不到 / 格式壞掉 → 用上一次拿到的;一次都沒拿到 → 用 fallback。
 * 從不 throw,footer 不會因為作品站掛掉而整頁 500。
 */

const { isSafeUrl } = require('./util');

const DEFAULT_TTL_MS = 10 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 3000;

function isValidData(data) {
  if (!data || typeof data !== 'object') return false;
  if (!data.brand || typeof data.brand.name !== 'string' || !isSafeUrl(data.brand.home)) return false;
  if (data.tools != null && !Array.isArray(data.tools)) return false;
  if (data.owner != null && (typeof data.owner !== 'object' || typeof data.owner.name !== 'string')) return false;
  return true;
}

async function fetchWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * @param {string} url  清單網址(http/https)
 * @param {object} [options]
 * @param {number} [options.ttlMs]      快取多久(預設 10 分鐘)
 * @param {number} [options.timeoutMs]  單次抓取逾時(預設 3 秒)
 * @param {object} [options.fallback]   一次都沒拿到時用的清單(建議放一份內建的)
 * @param {Function} [options.fetchImpl] 預設 globalThis.fetch(Node 18+)
 * @param {Function} [options.now]      測試用時鐘
 * @returns {{ get: () => Promise<object|null> }}
 */
function createBrandSource(url, options) {
  if (!isSafeUrl(url)) throw new Error('brand-footer-kit: 清單網址必須是 http(s) 絕對網址');
  const opts = options || {};
  const ttlMs = opts.ttlMs == null ? DEFAULT_TTL_MS : opts.ttlMs;
  const timeoutMs = opts.timeoutMs == null ? DEFAULT_TIMEOUT_MS : opts.timeoutMs;
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const now = opts.now || Date.now;

  let current = null;
  let fetchedAt = -Infinity;
  let inflight = null;

  async function refresh() {
    try {
      const data = await fetchWithTimeout(fetchImpl, url, timeoutMs);
      if (isValidData(data)) current = data;
    } catch (_) {
      // 留著上一份;下一次過了 TTL 再試
    }
    fetchedAt = now();
  }

  async function get() {
    if (now() - fetchedAt >= ttlMs) {
      inflight = inflight || refresh().finally(() => { inflight = null; });
      await inflight;
    }
    return current || opts.fallback || null;
  }

  return { get };
}

module.exports = { createBrandSource, isValidData };

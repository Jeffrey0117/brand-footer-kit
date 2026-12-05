'use strict';
// 把 phone.js(+ util.js)包成瀏覽器直接跑的一支 docs/phone.js,放在 GitHub Pages:
// https://jeffrey0117.github.io/brand-footer-kit/phone.js
// 各站只放 <script src=… async>,手機的畫面、樣式、資料都從這裡和 brand.json 讀,改了不用重新部署各站。
//
// 用法:npm run build:browser(測試會檢查 docs/phone.js 是不是最新的)

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const MODULES = ['util', 'phone'];

// 在瀏覽器裡跑的入口:讀 brand.json → 畫手機 → 把樣式和手機塞進頁面
const ENTRY = `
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
`;

function wrapModule(name) {
  const src = fs.readFileSync(path.join(ROOT, `${name}.js`), 'utf8').replace(/\r\n/g, '\n');
  return `defs[${JSON.stringify(name)}] = function (module, exports, require) {\n${src}\n};`;
}

/** 回傳 docs/phone.js 該有的內容(純函式,測試拿來比對) */
function buildBrowserPhone() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  return [
    `/* brand-footer-kit ${pkg.version} 假手機(瀏覽器版)。自動產生,別手改:改 phone.js 後跑 npm run build:browser */`,
    '(function () {',
    'var defs = {}; var cache = {};',
    'function req(name) {',
    "  name = name.replace(/^\\.\\//, '');",
    '  if (cache[name]) return cache[name].exports;',
    '  var module = { exports: {} }; cache[name] = module;',
    '  defs[name](module, module.exports, req);',
    '  return module.exports;',
    '}',
    ...MODULES.map(wrapModule),
    ENTRY.trim(),
    '})();',
    '',
  ].join('\n');
}

if (require.main === module) {
  const out = path.join(ROOT, 'docs', 'phone.js');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buildBrowserPhone());
  process.stdout.write(`wrote ${path.relative(ROOT, out)}\n`);
}

module.exports = { buildBrowserPhone };

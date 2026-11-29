// 英文版：依 data/i18n/ui.json（中文片段 → 英文）把中文頁面轉成 docs/en/ 下的英文頁面
// 內容資料（案件、事件、指標等）由 build.js 依 data/i18n/*.json 另行輸出英文資料檔
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const CJK = /[　-〿一-鿿＀-￯]/;
const RUN = /[　-〿一-鿿＀-￯][　-〿一-鿿＀-￯0-9A-Za-z%．\.、，。「」（）《》・：；？！／\-\s]*[　-〿一-鿿＀-￯]|[一-鿿]/g;
const load = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
const UI = Object.assign({}, ...fs.readdirSync(path.join(root, 'data/i18n')).filter(f => /^ui.*\.json$/.test(f)).sort().map(f => load(path.join(root, 'data/i18n', f))));
// 不得在程式碼中替換的片段（作為共用資料檔的鍵值或正規式使用）
const KEEP = new Set(['臺', '台', '年', '處', '完成', '已修復', '受損', '數化']);
function runs(s) { const u = new Set(); for (const m of s.match(RUN) || []) u.add(m.trim()); return [...u].filter(Boolean); }
function translate(s, dict = UI) {
  const keys = Object.keys(dict).filter(k => !KEEP.has(k) && dict[k] != null && s.includes(k)).sort((a, b) => b.length - a.length);
  if (!keys.length) return s;
  const re = new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return s.replace(re, m => dict[m]);
}
// 只換「整個字串值完全相同」的資料值，供共用資料檔（官方範圍、統計）使用
function mapValues(v, dict = UI) {
  if (typeof v === 'string') return dict[v] != null && !KEEP.has(v) ? dict[v] : v;
  if (Array.isArray(v)) return v.map(x => mapValues(x, dict));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapValues(x, dict)]));
  return v;
}
function missing(s) { return runs(s).filter(r => !(r in UI) && !KEEP.has(r)); }
module.exports = { translate, mapValues, runs, missing, UI, CJK };
if (require.main === module) {
  const files = process.argv.slice(2);
  const all = new Set(); for (const f of files) for (const r of missing(fs.readFileSync(f, 'utf8'))) all.add(r);
  console.log(JSON.stringify([...all].sort((a, b) => b.length - a.length), null, 0));
}

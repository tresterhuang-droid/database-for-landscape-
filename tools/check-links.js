// 連結檢查與網頁封存：在 GitHub Actions 每週執行（沙盒與本機不必執行）
// 1. 逐一檢查所有來源連結的狀態  2. 查詢 Wayback Machine 是否已有快照  3. 沒有快照且連結可用者，送出封存請求（每次執行有上限）
// 結果寫入 data/link_status.json，由 tools/build.js 輸出到網站
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const P = path.join(root, 'data/link_status.json');
const prev = fs.existsSync(P) ? JSON.parse(fs.readFileSync(P, 'utf8')) : {};
const today = new Date().toISOString().slice(0, 10);
const MAX_SAVE = +(process.env.MAX_SAVE || 40), UA = 'Mozilla/5.0 (compatible; WaveInTaiwanLinkCheck/1.0; +https://map.waveintaiwan.com/data.html)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tsv = f => fs.readFileSync(path.join(root, f), 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
const urls = new Set();
for (const c of JSON.parse(fs.readFileSync(path.join(root, 'data/cases.json'), 'utf8'))) for (const s of c.sources || []) urls.add(s.u);
for (const e of JSON.parse(fs.readFileSync(path.join(root, 'data/events.json'), 'utf8'))) if (e.url) urls.add(e.url);
for (const r of tsv('data/costs.tsv')) urls.add(r[6]);
for (const r of tsv('data/institutions.tsv')) urls.add(r[7]);
const list = [...urls].filter(u => /^https?:\/\//.test(u));

async function get(u, ms = 20000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(u, { redirect: 'follow', signal: ac.signal, headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' } }); try { await r.body?.cancel(); } catch {} return r.status; }
  catch (e) { return e.name === 'AbortError' ? 'timeout' : 'error'; }
  finally { clearTimeout(t); }
}
async function snapshot(u) {
  try {
    const r = await fetch('https://archive.org/wayback/available?url=' + encodeURIComponent(u), { headers: { 'user-agent': UA } });
    const j = await r.json(); const s = j?.archived_snapshots?.closest;
    return s?.available ? s.url.replace(/^http:/, 'https:') : null;
  } catch { return null; }
}
(async () => {
  let saved = 0;
  for (const u of list) {
    const o = prev[u] || {};
    const st = await get(u);
    const dead = st === 404 || st === 410 || st === 'error';
    o.status = st; o.checked = today;
    o.fails = dead ? (o.fails || 0) + 1 : 0;          // 連續兩次以上才在網站標示失效，避免暫時性錯誤
    if (!o.archive) o.archive = await snapshot(u);
    if (!o.archive && !dead && saved < MAX_SAVE) {
      await get('https://web.archive.org/save/' + u, 60000); saved++;
      await sleep(8000);
      o.archive = await snapshot(u);
    }
    prev[u] = o;
    console.log(String(st).padEnd(8), o.archive ? '封存' : '    ', u);
    await sleep(500);
  }
  for (const u of Object.keys(prev)) if (!urls.has(u)) delete prev[u];
  fs.writeFileSync(P, JSON.stringify(prev, null, 1));
  const n = list.length, a = list.filter(u => prev[u].archive).length, d = list.filter(u => prev[u].fails >= 2).length;
  console.log(`共 ${n} 個連結；已封存 ${a}；連續失效 ${d}；本次送出封存 ${saved}`);
})();

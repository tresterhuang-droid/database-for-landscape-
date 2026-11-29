// 分享預覽圖：docs/og/<id>.png 與 docs/og/site.png（1200×630），需本機 Chrome；資料更新後手動執行
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const topo = require('topojson-client'), simp = require('topojson-simplify');
const root = path.join(__dirname, '..');
const cases = JSON.parse(fs.readFileSync(path.join(root, 'data/cases.json'), 'utf8'));
const only = process.argv.slice(2);
const t = require('./node_modules/taiwan-atlas/counties-10t.json');
const ts = simp.simplify(simp.presimplify(t), 2e-5); const fc = topo.feature(ts, ts.objects.counties);
const feats = fc.features.filter(f => !['連江縣', '金門縣'].includes(f.properties.COUNTYNAME));
// 投影：經緯度線性，緯度 22–25.4、經度 119.3–122.1
const W = 300, H = 460, x = lng => (lng - 119.3) / 2.8 * W, y = lat => (25.4 - lat) / 3.4 * H;
const ring = r => 'M' + r.map(([a, b]) => x(a).toFixed(1) + ',' + y(b).toFixed(1)).join('L') + 'Z';
const d = feats.map(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => p.map(ring).join('')).join('')).join('');
const SC = { 規劃中: '#2f5d8a', 審議中: '#b7791f', 執行中: '#b3261e', 爭議中: '#7b3fa0', 已完成: '#6b6f76', 已滅失: '#2b2d31', 中止: '#3f7d4e', 待查: '#8a8d93' };
const SH = { 區段徵收: 'circle', 市地重劃: 'square', 都市更新: 'diamond', 古蹟燒: 'triangle', 非正式歷史建築: 'ring' };
const esc = v => String(v ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const mark = (shape, cx, cy, r, fill) => shape === 'square' ? `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" rx="2" fill="${fill}" stroke="#fff" stroke-width="3"/>`
  : shape === 'diamond' ? `<polygon points="${cx},${cy - r * 1.3} ${cx + r * 1.3},${cy} ${cx},${cy + r * 1.3} ${cx - r * 1.3},${cy}" fill="${fill}" stroke="#fff" stroke-width="3"/>`
  : shape === 'triangle' ? `<polygon points="${cx},${cy - r * 1.3} ${cx + r * 1.2},${cy + r} ${cx - r * 1.2},${cy + r}" fill="${fill}" stroke="#fff" stroke-width="3"/>`
  : shape === 'ring' ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${fill}" stroke-width="${Math.max(2.5, r * 0.45)}"/>`
  : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="3"/>`;
const page = (c) => {
  const type = c ? (c.type || '區段徵收') : '', col = c ? (SC[c.status] || '#8a8d93') : '#b3261e';
  const dots = c ? `<circle cx="${x(c.lng)}" cy="${y(c.lat)}" r="34" fill="${col}" opacity=".16"/>` + mark(SH[type], x(c.lng), y(c.lat), 13, col)
    : cases.map(k => mark(SH[k.type || '區段徵收'], x(k.lng), y(k.lat), 6, SC[k.status] || '#8a8d93')).join('');
  const sum = c ? String(c.summary).replace(/\s+/g, '') : '';
  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#ffffff;color:#202020;font-family:"Noto Sans CJK TC","Noto Sans TC","PingFang TC",sans-serif;display:grid;grid-template-columns:1fr 360px;overflow:hidden}
.l{padding:56px 40px 48px 64px;display:flex;flex-direction:column}
.brand{margin:-56px -40px 0 -64px;padding:22px 40px 18px 64px;background:#101010;border-bottom:5px solid #0bb4aa;display:flex;align-items:center;gap:18px;color:#c3c4c7;font-size:22px}.brand img{height:54px}
.k{display:flex;align-items:center;gap:14px;margin-top:40px;font-size:26px;color:#5f636b}
.b{color:#fff;background:${col};border-radius:999px;padding:2px 18px;font-size:24px}
h1{font-family:"Noto Serif CJK TC","Noto Serif TC",serif;font-size:${c && c.name.length > 16 ? 52 : 62}px;line-height:1.2;margin-top:18px;font-weight:700}
p{font-size:25px;line-height:1.6;color:#3b3e44;margin-top:22px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.f{margin-top:auto;font-size:22px;color:#08867e;border-top:2px solid #0bb4aa;padding-top:14px}
.r{background:#eef5f4;display:grid;place-items:center}
</style></head><body><div class="l">
<div class="brand"><img src="file://${path.join(root, 'docs/brand/logo@2x.png')}">台灣爭議地景地圖</div>
${c ? `<div class="k">${esc(type)}・${esc(c.county)}<span class="b">${esc(c.status)}</span></div><h1>${esc(c.name)}</h1><p>${esc(sum)}</p>`
  : `<div class="k">區段徵收・市地重劃・都市更新・古蹟燒・非正式歷史建築</div><h1>誰決定一塊土地<br>與一棟建物的去留</h1><p>${cases.length} 個案件，事實、時間軸、安置代價與制度脈絡，每案附可查證來源。</p>`}
<div class="f">map.waveintaiwan.com</div></div>
<div class="r"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d}" fill="#fff" stroke="#9aa0a8" stroke-width="1.2"/>${dots}</svg></div>
</body></html>`;
};
const dir = path.join(root, 'docs/og'); fs.mkdirSync(dir, { recursive: true });
const tmp = '/tmp/og-card.html';
const shot = (html, out) => { fs.writeFileSync(tmp, html); execFileSync('google-chrome', ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--screenshot=/tmp/og-shot.png', 'file://' + tmp], { stdio: 'ignore' }); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=86,optimize=True)', '/tmp/og-shot.png', out]); };
if (!only.length || only.includes('site')) shot(page(null), path.join(dir, 'site.jpg'));
for (const c of cases) if (!only.length || only.includes(c.id)) shot(page(c), path.join(dir, c.id + '.jpg'));
console.log('done');

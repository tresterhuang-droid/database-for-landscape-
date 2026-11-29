// 文資點位 × 案件範圍：逐一判斷 data/heritage.tsv 的點是否落在案件範圍（docs/bounds.js）內，結果存成 data/heritage_overlap.json
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const hp = path.join(root, 'data/heritage.tsv');
if (!fs.existsSync(hp)) { console.log('尚無 heritage.tsv，略過'); process.exit(0); }
const H = fs.readFileSync(hp, 'utf8').trim().split('\n').slice(1).map(l => { const [kind, id, name, level, lng, lat, city] = l.split('\t'); return { kind, id, name, level, lng: +lng, lat: +lat, city }; });
const window = {}; eval(fs.readFileSync(path.join(root, 'docs/bounds.js'), 'utf8'));
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const inPoly = (x, y, p) => inRing(x, y, p[0]) && !p.slice(1).some(h => inRing(x, y, h));
const URL = { 古蹟: 'monument', 歷史建築: 'historicalBuilding', 聚落建築群: 'groupsOfBuildings', 紀念建築: 'commemorativeBuilding' };
const out = {};
for (const f of window.WAVE_BOUNDS.features) {
  const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  let [x0, y0, x1, y1] = [180, 90, -180, -90];
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const hits = H.filter(h => h.lng >= x0 && h.lng <= x1 && h.lat >= y0 && h.lat <= y1 && polys.some(p => inPoly(h.lng, h.lat, p)));
  if (hits.length) out[f.properties.case] = hits.map(h => ({ name: h.name, cls: h.kind, lvl: h.level === h.kind ? '' : h.level, id: h.id, url: `https://nchdb.boch.gov.tw/assets/advanceSearch/${URL[h.kind]}/${h.id}`, prec: f.properties.precision === '示意範圍' ? '示意範圍' : '公告範圍', lng: h.lng, lat: h.lat }));
  console.log(f.properties.case, hits.length);
}
fs.writeFileSync(path.join(root, 'data/heritage_overlap.json'), JSON.stringify(out, null, 1));

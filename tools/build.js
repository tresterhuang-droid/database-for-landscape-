// 產生：site/data.js（網站內建資料）、sheet/cases.csv、sheet/events.csv（Google 試算表後台用）
const fs = require('fs'), path = require('path');
const topo = require('topojson-client');
const root = path.join(__dirname, '..');
const cases = JSON.parse(fs.readFileSync(path.join(root, 'data/cases.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(path.join(root, 'data/events.json'), 'utf8'));

// 基本檢查
const ids = new Set(cases.map(c => c.id));
for (const e of events) if (!ids.has(e.case)) throw new Error('未知案件 ' + e.case);

// 縣市界線（去除金門、連江以聚焦本島與澎湖）
const t = require('./node_modules/taiwan-atlas/counties-10t.json');
const simp = require('topojson-simplify'); const ts = simp.simplify(simp.presimplify(t), 4e-6); const fc = topo.feature(ts, ts.objects.counties);
const r = n => Math.round(n * 1000) / 1000;
const roundCoords = c => typeof c[0] === 'number' ? [r(c[0]), r(c[1])] : c.map(roundCoords);
const geo = {
  type: 'FeatureCollection',
  features: fc.features.filter(f => !['連江縣', '金門縣'].includes(f.properties.COUNTYNAME))
    .map(f => ({ type: 'Feature', properties: { n: f.properties.COUNTYNAME }, geometry: { type: f.geometry.type, coordinates: roundCoords(f.geometry.coordinates) } }))
};

fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs/data.js'),
  '/* 由 tools/build.js 產生；改資料請改 data/*.json 或 Google 試算表 */\n' +
  'window.WAVE_CASES=' + JSON.stringify(cases) + ';\n' +
  'window.WAVE_EVENTS=' + JSON.stringify(events) + ';\n');
const bp = path.join(root, 'data/boundaries.geojson');
const bounds = fs.existsSync(bp) ? JSON.parse(fs.readFileSync(bp, 'utf8')) : { type: 'FeatureCollection', features: [] };
// 官方範圍（政府開放資料）：全部輸出為比較圖層，對應到案件者併入案件範圍
const op = path.join(root, 'data/official.geojson');
const official = fs.existsSync(op) ? JSON.parse(fs.readFileSync(op, 'utf8')) : { type: 'FeatureCollection', features: [] };
for (const f of official.features) if (f.properties.case && !bounds.features.some(b => b.properties.case === f.properties.case))
  bounds.features.push({ type: 'Feature', properties: { case: f.properties.case, precision: f.properties.precision || '官方範圍', source: f.properties.source, url: f.properties.url, area_ha: f.properties.area_ha, caveat: f.properties.note || '' }, geometry: f.geometry });
// 示意範圍：以國土測繪中心地段圖（段籍類別為區段徵收之地段）描繪，非官方公告範圍
const sp = path.join(root, 'data/schematic.json');
const ringHa = r => { const R = 6378137, rad = Math.PI / 180; let a = 0; for (let i = 0; i < r.length - 1; i++) { const [x1, y1] = r[i], [x2, y2] = r[i + 1]; a += (x2 - x1) * rad * (2 + Math.sin(y1 * rad) + Math.sin(y2 * rad)); } return Math.abs(a * R * R / 2) / 1e4; };
if (fs.existsSync(sp)) for (const [id, s] of Object.entries(JSON.parse(fs.readFileSync(sp, 'utf8')))) if (!bounds.features.some(b => b.properties.case === id))
  bounds.features.push({ type: 'Feature', properties: { case: id, precision: '示意範圍', source: '國土測繪中心地段圖（' + s.sections + '）', url: 'https://maps.nlsc.gov.tw/', area_ha: Math.round(s.rings.reduce((t, r) => t + ringHa(r), 0) * 10) / 10, caveat: s.caveat || '' }, geometry: { type: 'MultiPolygon', coordinates: s.rings.map(r => [r]) } });
fs.writeFileSync(path.join(root, 'docs/official.js'), 'window.WAVE_OFFICIAL=' + JSON.stringify(official) + ';\n');
// 全國已公告區段徵收案件（地政司）
const csvLines = fs.readFileSync(path.join(root, 'data/moi_cases.csv'), 'utf8').replace(/^\ufeff/, '').trim().split('\n');
const splitCsv = l => { const o = []; let f = '', q = false; for (const ch of l) { if (q) { if (ch === '"') q = false; else f += ch; } else if (ch === '"') q = true; else if (ch === ',') { o.push(f); f = ''; } else f += ch; } o.push(f); return o; };
const moi = csvLines.slice(1).map(splitCsv).map(r => ({ id: r[0], status: r[2], county: r[3], name: r[4], org: r[5], area: +r[6] || null, build: +r[7] || null, pub: +r[8] || null, date: r[9] }));
fs.writeFileSync(path.join(root, 'docs/moi.js'), 'window.WAVE_MOI=' + JSON.stringify(moi) + ';\n');
for (const f of bounds.features) if (!ids.has(f.properties.case)) throw new Error('範圍檔有未知案件 ' + f.properties.case);
fs.writeFileSync(path.join(root, 'docs/bounds.js'), '/* 徵收範圍：由 tools/import-boundary.js 匯入 */\nwindow.WAVE_BOUNDS=' + JSON.stringify(bounds) + ';\n');

// CSV
const esc = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const caseCols = ['id', 'verified', 'type', 'name', 'county', 'lat', 'lng', 'status', 'area', 'area_note', 'agency', 'period', 'summary', 'controversy', 'wave_view', 'legal', 'sources'];
const caseRows = cases.map(c => caseCols.map(k => k === 'sources' ? c.sources.map(s => s.t + ' | ' + s.u).join('\n') : c[k]).map(esc).join(','));
fs.mkdirSync(path.join(root, 'sheet'), { recursive: true });
fs.writeFileSync(path.join(root, 'sheet/cases.csv'), '﻿' + [caseCols.join(','), ...caseRows].join('\n'));
const evCols = ['case', 'date', 'type', 'title', 'url'];
fs.writeFileSync(path.join(root, 'sheet/events.csv'), '﻿' + [evCols.join(','), ...events.map(e => evCols.map(k => esc(e[k])).join(','))].join('\n'));
// 古蹟燒母體盤點
const inv = fs.readFileSync(path.join(root, 'data/fire_inventory.tsv'), 'utf8').trim().split('\n').slice(1).map(l => { const [date, name, county, legal, cls, note, cs] = l.split('\t'); return { date, name, county, legal, cls, note: note || '', case: cs || '' }; });
for (const r of inv) if (r.case && !ids.has(r.case)) throw new Error('盤點表未知案件 ' + r.case);
fs.writeFileSync(path.join(root, 'docs/fire_inventory.js'), 'window.WAVE_FIRES = ' + JSON.stringify(inv) + ';\n');
// 連結狀態與封存（由 tools/check-links.js 於 GitHub Actions 更新）
const ls = fs.existsSync(path.join(root, 'data/link_status.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'data/link_status.json'), 'utf8')) : {};
const links = {}; for (const [u, o] of Object.entries(ls)) if (o.archive || o.fails >= 2) links[u] = { a: o.archive || '', x: o.fails >= 2 ? 1 : 0, c: o.checked };
fs.writeFileSync(path.join(root, 'docs/links.js'), 'window.WAVE_LINKS = ' + JSON.stringify(links) + ';\n');
// 制度時間軸
const inst = fs.readFileSync(path.join(root, 'data/institutions.tsv'), 'utf8').trim().split('\n').slice(1).map(l => { const [date, domain, kind, title, note, cs, source, url] = l.split('\t'); return { date, domain, kind, title, note, cases: cs ? cs.split(',') : [], source, url }; });
for (const r of inst) { for (const c of r.cases) if (!ids.has(c)) throw new Error('制度時間軸未知案件 ' + c); if (!/^https?:\/\//.test(r.url)) throw new Error('制度時間軸缺來源 ' + r.title); }
fs.writeFileSync(path.join(root, 'docs/institutions.js'), 'window.WAVE_INST = ' + JSON.stringify(inst) + ';\n');
// 延伸閱讀層：公視《我們的島》專題（摘要由本會改寫，連回原報導）
const oi = JSON.parse(fs.readFileSync(path.join(root, 'data/ourisland.json'), 'utf8'));
const OIB = 'https://ourisland.pts.org.tw/content/';
for (const r of oi) { if (r.case && !ids.has(r.case)) throw new Error('我們的島未知案件 ' + r.case); if (!(r.lat > 10 && r.lng > 110)) throw new Error('我們的島缺座標 ' + r.id); }
// 島在現場：依文字地名定位到鄉鎮代表點（或檔案中直接給的座標），同點者以螺旋微移避免重疊
const { locate, nearest } = require('./gazetteer');
const field = fs.readFileSync(path.join(root, 'data/ourisland_field.tsv'), 'utf8').trim().split('\n').slice(1).map(l => {
  const [id, date, title, geo, kind, summary, cs] = l.split('\t');
  const m = geo.match(/^(\d+\.\d+),(\d+\.\d+)(?:@(.+))?$/);
  let loc = m ? { lat: +m[1], lng: +m[2], place: m[3] || '', prec: '地點' } : locate(geo);
  if (!loc) throw new Error('島在現場無法定位 ' + id + ' ' + geo);
  if (cs && !ids.has(cs)) throw new Error('島在現場未知案件 ' + cs);
  return { id, field: true, title, latest: date, place: loc.place || nearest(loc.lat, loc.lng), prec: loc.prec, lat: loc.lat, lng: loc.lng, kind, summary, case: cs || '', reports: [] };
});
const seen = {};
for (const r of field) { const k = r.lat.toFixed(3) + ',' + r.lng.toFixed(3); const n = seen[k] = (seen[k] || 0) + 1; if (n > 1) { const a = n * 2.4, d = 0.006 * Math.sqrt(n); r.lat = +(r.lat + d * Math.sin(a)).toFixed(4); r.lng = +(r.lng + d * Math.cos(a)).toFixed(4); } }
fs.writeFileSync(path.join(root, 'docs/ourisland.js'), 'window.WAVE_OI = ' + JSON.stringify(oi.map(r => ({ ...r, url: OIB + r.id, reports: r.reports.map(([id, t]) => ({ t, u: OIB + id })) })).concat(field.map(r => ({ ...r, url: OIB + r.id })))) + ';\n');
// 安置與代價指標
const costs = fs.readFileSync(path.join(root, 'data/costs.tsv'), 'utf8').trim().split('\n').slice(1).map(l => { const [cs, key, value, as_of, voice, source, url] = l.split('\t'); return { case: cs, key, value, as_of: as_of || '', voice, source, url }; });
for (const r of costs) { if (!ids.has(r.case)) throw new Error('代價指標未知案件 ' + r.case); if (!/^https?:\/\//.test(r.url)) throw new Error('代價指標缺來源 ' + r.case + ' ' + r.key); }
fs.writeFileSync(path.join(root, 'docs/costs.js'), 'window.WAVE_COSTS = ' + JSON.stringify(costs) + ';\n');
// 每案靜態頁
const ovp = path.join(root, 'data/heritage_overlap.json');
const overlaps = fs.existsSync(ovp) ? JSON.parse(fs.readFileSync(ovp, 'utf8')) : {};
fs.writeFileSync(path.join(root, 'docs/overlap.js'), 'window.WAVE_OVERLAP = ' + JSON.stringify(overlaps) + ';\nwindow.WAVE_OVERLAP_READY = ' + fs.existsSync(ovp) + ';\n');
require('./static-pages')({ root, cases, events, costs, inst, links, overlaps, oi: oi.concat(field) });
// 下載檔與更新紀錄
const dl = path.join(root, 'docs/download'); fs.mkdirSync(dl, { recursive: true });
fs.copyFileSync(path.join(root, 'sheet/cases.csv'), path.join(dl, 'cases.csv'));
fs.copyFileSync(path.join(root, 'sheet/events.csv'), path.join(dl, 'events.csv'));
fs.copyFileSync(path.join(root, 'data/costs.tsv'), path.join(dl, 'costs.tsv'));
fs.copyFileSync(path.join(root, 'data/institutions.tsv'), path.join(dl, 'institutions.tsv'));
if (fs.existsSync(path.join(root, 'data/heritage_overlap.json'))) fs.copyFileSync(path.join(root, 'data/heritage_overlap.json'), path.join(dl, 'heritage_overlap.json'));
fs.writeFileSync(path.join(dl, 'cases.geojson'), JSON.stringify({ type: 'FeatureCollection', features: cases.map(c => ({ type: 'Feature', properties: Object.fromEntries(Object.entries(c).filter(([k]) => !['lat', 'lng'].includes(k)).map(([k, v]) => [k, k === 'sources' ? v.map(s => s.t + ' | ' + s.u).join('\n') : v])), geometry: { type: 'Point', coordinates: [c.lng, c.lat] } })) }));
fs.writeFileSync(path.join(dl, 'boundaries.geojson'), JSON.stringify(bounds));
fs.writeFileSync(path.join(dl, 'official.geojson'), JSON.stringify(official));
fs.copyFileSync(path.join(root, 'data/fire_inventory.tsv'), path.join(dl, 'fire_inventory.tsv'));
let log = [];
try { log = require('child_process').execSync('git log --date=short --pretty=%ad%x09%h%x09%s', { cwd: root }).toString().trim().split('\n').map(l => l.split('\t')).filter(([, , s]) => s && !/^Initial commit|^同步/.test(s)).map(([d, h, s]) => ({ d, h, s })); } catch (e) {}
fs.writeFileSync(path.join(root, 'docs/changelog.js'), '/* 由 tools/build.js 依 git 紀錄產生 */\nwindow.WAVE_LOG = ' + JSON.stringify(log) + ';\n');
console.log(cases.length, 'cases,', bounds.features.length, 'boundaries,', official.features.length, 'official,', moi.length, 'moi,', events.length, 'events,');
require('./build-en');

// 地名索引：由 taiwan-atlas 鄉鎮界計算各鄉鎮市區與縣市的代表點，供《島在現場》依文字自動定位
const topo = require('topojson-client'), path = require('path');
const t = require('./node_modules/taiwan-atlas/towns-10t.json');
const fc = topo.feature(t, t.objects.towns);
const cen = g => { let best = null, A = 0; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; for (const p of polys) { const r = p[0]; let a = 0, x = 0, y = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; x += (r[j][0] + r[i][0]) * f; y += (r[j][1] + r[i][1]) * f; } a /= 2; if (Math.abs(a) > Math.abs(A)) { A = a; best = [x / (6 * a), y / (6 * a)]; } } return best; };
const norm = s => s.replace(/臺/g, '台');
const towns = fc.features.map(f => ({ county: norm(f.properties.COUNTYNAME), town: norm(f.properties.TOWNNAME), c: cen(f.geometry), g: f.geometry }));
const counties = {}; for (const x of towns) (counties[x.county] = counties[x.county] || []).push(x.c);
const ccen = Object.fromEntries(Object.entries(counties).map(([k, v]) => [k, [v.reduce((a, b) => a + b[0], 0) / v.length, v.reduce((a, b) => a + b[1], 0) / v.length]]));
const short = n => n.replace(/(縣|市)$/, '');
const tshort = n => n.length > 2 ? n.replace(/(鄉|鎮|市|區)$/, '') : n;
function locate(text) {
  text = norm(text);
  const hitC = Object.keys(ccen).filter(c => text.includes(c) || text.includes(short(c)));
  const cand = towns.filter(x => (!hitC.length || hitC.includes(x.county)) && (text.includes(x.town) || (tshort(x.town).length >= 2 && !/^(東|西|南|北|中)$/.test(tshort(x.town)) && text.includes(tshort(x.town)))));
  const strong = cand.filter(x => text.includes(x.town));
  const pick = (strong.length ? strong : cand).sort((a, b) => text.indexOf(a.town.slice(0, 2)) - text.indexOf(b.town.slice(0, 2)))[0];
  if (pick && (hitC.length || strong.length)) return { lng: +pick.c[0].toFixed(4), lat: +pick.c[1].toFixed(4), place: pick.county + pick.town, prec: '鄉鎮' };
  if (hitC.length) { const c = hitC[0]; return { lng: +ccen[c][0].toFixed(4), lat: +ccen[c][1].toFixed(4), place: c, prec: '縣市' }; }
  return null;
}
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
function nearest(lat, lng) { for (const x of towns) { const ps = x.g.type === 'Polygon' ? [x.g.coordinates] : x.g.coordinates; if (ps.some(p => inRing(lng, lat, p[0]))) return x.county + x.town; } return nearestC(lat, lng); }
function nearestC(lat, lng) { let b = null, bd = 1e9; for (const x of towns) { const d = (x.c[0] - lng) ** 2 + (x.c[1] - lat) ** 2; if (d < bd) { bd = d; b = x; } } return b ? b.county + b.town : ''; }
module.exports = { locate, nearest };
if (require.main === module) for (const s of process.argv.slice(2)) console.log(s, JSON.stringify(locate(s)));

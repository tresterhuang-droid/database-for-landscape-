// 英文版建置：docs/en/（介面由 ui*.json 轉換，內容由 data/i18n/*_en.json 覆蓋）
// 缺翻譯的欄位保留中文，並在 data/i18n/_missing.json 列出，方便補齊
const fs = require('fs'), path = require('path');
const { translate, mapValues, runs, UI } = require('./i18n');
const root = path.join(__dirname, '..'), docs = path.join(root, 'docs'), en = path.join(docs, 'en');
const SITE = 'https://map.waveintaiwan.com';
const load = f => { const p = path.join(root, 'data/i18n', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}; };
const readJS = f => { const window = {}; eval(fs.readFileSync(path.join(docs, f), 'utf8')); return window; };
const missing = {}; const miss = (k, v) => { if (v && /[一-鿿]/.test(v)) (missing[k] = missing[k] || []).push(v); };
const T = v => UI[v] != null ? UI[v] : v;   // 整值對照（縣市、狀態、類型等）
fs.mkdirSync(path.join(en, 'c'), { recursive: true });

// ---- 內容資料 ----
const CE = load('cases_en.json'), EE = load('events_en.json'), KE = load('costs_en.json'), IE = load('inst_en.json'), OE = load('oi_en.json'), FE = load('field_en.json'), RE = load('fire_en.json');
const W = readJS('data.js');
const FIELDS = ['name', 'summary', 'controversy', 'period', 'area_note', 'agency', 'legal', 'wave_view'];
const cases = W.WAVE_CASES.map(c => { const o = CE[c.id] || {}; const r = { ...c, status: T(c.status), type: T(c.type || '區段徵收'), county: T(c.county) };
  for (const k of FIELDS) { if (o[k] != null) r[k] = o[k]; else if (c[k]) miss('case:' + c.id + ':' + k, c[k]); } return r; });
const events = W.WAVE_EVENTS.map(e => { const k = e.case + '|' + e.title; const t = EE[k]; if (t == null) miss('event:' + k, e.title); return { ...e, type: T(e.type), title: t != null ? t : e.title }; });
fs.writeFileSync(path.join(en, 'data.js'), 'window.WAVE_CASES = ' + JSON.stringify(cases) + ';\nwindow.WAVE_EVENTS = ' + JSON.stringify(events) + ';\n');
const costs = readJS('costs.js').WAVE_COSTS.map(r => { const o = KE[r.case + '|' + r.key] || {}; if (o.value == null) miss('cost:' + r.case + '|' + r.key, r.value); return { ...r, key: T(r.key), voice: o.voice || T(r.voice), value: o.value != null ? o.value : r.value, as_of: r.as_of }; });
fs.writeFileSync(path.join(en, 'costs.js'), 'window.WAVE_COSTS = ' + JSON.stringify(costs) + ';\n');
const inst = readJS('institutions.js').WAVE_INST.map(r => { const o = IE[r.date + '|' + r.domain] || {}; if (o.title == null) miss('inst:' + r.date, r.title); return { ...r, domain: T(r.domain), kind: T(r.kind), title: o.title || r.title, note: o.note || r.note }; });
fs.writeFileSync(path.join(en, 'institutions.js'), 'window.WAVE_INST = ' + JSON.stringify(inst) + ';\n');
const oi = readJS('ourisland.js').WAVE_OI.map(r => { const o = (r.field ? FE : OE)[r.id] || {}; if (o.summary == null) miss('oi:' + r.id, r.summary);
  return { ...r, kind: T(r.kind), title: o.title || r.title, summary: o.summary || r.summary, place: o.place || T(r.place), reports: (r.reports || []).map((x, i) => ({ ...x, t: (o.reports || [])[i] || x.t })) }; });
fs.writeFileSync(path.join(en, 'ourisland.js'), 'window.WAVE_OI = ' + JSON.stringify(oi) + ';\n');
const fires = readJS('fire_inventory.js').WAVE_FIRES.map(f => ({ ...f, name: RE[f.name] || f.name, county: T(f.county), legal: T(f.legal), note: RE['note:' + f.note] || f.note }));
fs.writeFileSync(path.join(en, 'fire_inventory.js'), 'window.WAVE_FIRES = ' + JSON.stringify(fires) + ';\n');
// 共用圖資：只換整值相同的狀態、精度等欄位
for (const f of ['bounds.js', 'official.js', 'moi.js']) { const src = fs.readFileSync(path.join(docs, f), 'utf8'); fs.writeFileSync(path.join(en, f), src.replace(/(window\.\w+\s*=\s*)([\s\S]*?);\s*$/m, (m, a, j) => { try { return a + JSON.stringify(mapValues(JSON.parse(j))) + ';'; } catch { return m; } })); }
for (const f of ['overlap.js']) { const src = fs.readFileSync(path.join(docs, f), 'utf8'); fs.writeFileSync(path.join(en, f), src.replace(/(window\.\w+\s*=\s*)([\s\S]*?);\s*$/m, (m, a, j) => { try { return a + JSON.stringify(mapValues(JSON.parse(j))) + ';'; } catch { return m; } })); }
fs.copyFileSync(path.join(docs, 'changelog.js'), path.join(en, 'changelog.js'));

// ---- 頁面 ----
const SHARED = ['vendor/', 'brand/', 'towns.js', 'villages.js', 'links.js', 'config.js', 'og/', 'download/'];
function pageEn(html, depth = 1) {
  const up = '../'.repeat(depth);
  let s = translate(html).replace('<html lang="zh-Hant">', '<html lang="en">');
  for (const p of SHARED) s = s.split(`src="${p}`).join(`src="${up}${p}`).split(`href="${p}`).join(`href="${up}${p}`).split(`'${p}`).join(`'${up}${p}`);
  s = s.split(`srcset="brand/`).join(`srcset="${up}brand/`).split(', brand/').join(', ' + up + 'brand/');
  s = s.split(SITE + '/c/').join(SITE + '/en/c/').replace(`href="${SITE}/"`, `href="${SITE}/en/"`).replace(`content="${SITE}/"`, `content="${SITE}/en/"`);
  // 英文語序修正：數量詞與年份
  s = s.split("`${esc(k)} ${n} 處`).join('、')").join("`${n} × ${esc(k)}`).join(', ')").split("y + ' 年'").join("String(y)").split(' contains  ').join(' contains ');
  // 殘留全形標點換成英文標點（僅在非中文字旁）
  s = s.replace(/（/g, ' (').replace(/）/g, ')').replace(/、/g, ', ').replace(/：/g, ': ').replace(/。/g, '.').replace(/，/g, ', ').replace(/；/g, '; ').replace(/ \(\$\{/g, ' (${').replace(/\} \(/g, '} (');
  s = s.replace(/<a class="lang" href="[^"]*"[^>]*>EN<\/a>/, `<a class="lang" href="${up}" hreflang="zh-Hant" lang="zh-Hant">中文</a>`);
  return s;
}
for (const f of ['index.html', 'method.html', 'data.html', 'timeline.html']) {
  const out = pageEn(fs.readFileSync(path.join(docs, f), 'utf8'));
  fs.writeFileSync(path.join(en, f), out);
  for (const r of runs(out.replace(/<a class="lang"[^<]*<\/a>/, ''))) miss('ui:' + f, r);
}
// 靜態案件頁
const field = oi.filter(r => r.field), feat = oi.filter(r => !r.field);
// 來源清單與文資名稱是中文原件的專名，不做替換
function protectTranslate(h) {
  const keep = [];
  const hold = m => (keep.push(m), `\u0000${keep.length - 1}\u0000`);
  h = h.replace(/<ol class="src">[\s\S]*?<\/ol>/g, hold).replace(/<a href="https?:\/\/(?!map\.waveintaiwan\.com)[^"]*"[^>]*>[^<]*<\/a>/g, m => /[一-鿿]/.test(m) ? hold(m) : m);
  return translate(h).replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i].split('rel="noopener">封存<').join('rel="noopener">Archive<').split('class="dead">原連結失效<').join('class="dead">Link dead<'));
}
require('./static-pages')({ root, cases, events, costs, inst, links: readJS('links.js').WAVE_LINKS, overlaps: readJS('overlap.js').WAVE_OVERLAP, oi: feat.concat(field), lang: 'en', post: h => protectTranslate(h).replace('<html lang="zh-Hant">', '<html lang="en">').split('../brand/').join('../../brand/').split('>methodology</a>').join('>Methodology</a>') });
fs.writeFileSync(path.join(root, 'data/i18n/_missing.json'), JSON.stringify(missing, null, 1));
const n = Object.values(missing).reduce((a, v) => a + v.length, 0);
console.log('en:', cases.length, 'cases;', n, 'untranslated strings (data/i18n/_missing.json)');

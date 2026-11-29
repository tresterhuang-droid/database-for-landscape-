// 每案靜態頁：docs/c/<id>.html，供搜尋引擎索引與社群分享預覽；另產生 sitemap.xml、robots.txt
const fs = require('fs'), path = require('path');
const SITE = 'https://map.waveintaiwan.com';
const STATUS_C = { 規劃中: '#2f5d8a', 審議中: '#b7791f', 執行中: '#b3261e', 爭議中: '#7b3fa0', 已完成: '#6b6f76', 已滅失: '#2b2d31', 中止: '#3f7d4e', 待查: '#8a8d93' };
const SHAPE = { 區段徵收: 'circle', 市地重劃: 'square', 都市更新: 'diamond', 古蹟燒: 'triangle', 非正式歷史建築: 'ring' };
const { UI } = require('./i18n');
for (const M of [STATUS_C, SHAPE]) for (const k of Object.keys(M)) if (UI[k]) M[UI[k]] = M[k];
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const safe = u => /^https?:\/\//.test(u || '') ? u : '#';
const shapeSVG = (shape, fill, size) => {
  const h = size / 2, w = 1.5;
  const body = shape === 'square' ? `<rect x="${w}" y="${w}" width="${size - 2 * w}" height="${size - 2 * w}" rx="1.5"/>`
    : shape === 'diamond' ? `<polygon points="${h},${w} ${size - w},${h} ${h},${size - w} ${w},${h}"/>`
    : shape === 'triangle' ? `<polygon points="${h},${w} ${size - w},${size - w} ${w},${size - w}"/>`
    : shape === 'ring' ? `<circle cx="${h}" cy="${h}" r="${h - 3}" fill="none" stroke="${fill}" stroke-width="4"/>`
    : `<circle cx="${h}" cy="${h}" r="${h - w}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><g fill="${fill}">${body}</g></svg>`;
};
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const fmtArea = a => a == null ? '' : (a >= 100 ? Math.round(a).toLocaleString('en') : a) + ' 公頃';

module.exports = function staticPages({ root, cases, events, costs, inst, links, overlaps = {}, oi = [], lang = 'zh', post = h => h }) {
  const EN = lang === 'en', BASE = EN ? SITE + '/en' : SITE;
  const out = path.join(root, EN ? 'docs/en/c' : 'docs/c'); fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (f.endsWith('.html')) fs.unlinkSync(path.join(out, f));
  const css = fs.readFileSync(path.join(root, 'tools/static-page.css'), 'utf8');
  const src = (u, t) => { const L = links[u] || {}; return `<a href="${esc(safe(u))}" rel="noopener">${esc(t)}</a>${L.x ? '<span class="dead">原連結失效</span>' : ''}${L.a ? ` <a class="arc" href="${esc(L.a)}" rel="noopener">封存</a>` : ''}`; };
  const urls = [];
  for (const c of cases) {
    const type = c.type || '區段徵收', url = `${BASE}/c/${c.id}.html`;
    const og = fs.existsSync(path.join(root, 'docs/og', c.id + '.jpg')) ? `${SITE}/og/${c.id}.jpg` : `${SITE}/og/site.jpg`;
    const desc = clip(`${type}｜${c.county}｜${c.status}。${c.summary}`, 150);
    const ev = events.filter(e => e.case === c.id).concat(inst.filter(r => r.kind !== '事件' && r.cases.includes(c.id)).map(r => ({ date: r.date, type: '制度', title: r.title, url: r.url })))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const cr = costs.filter(r => r.case === c.id);
    const ov = overlaps[c.id] || [];
    urls.push([url, c.verified]);
    const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.name)}｜${esc(type)}｜台灣爭議地景地圖</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="台灣爭議地景地圖｜台灣浪潮協會">
<meta property="og:title" content="${esc(c.name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: c.name, description: desc, dateModified: c.verified, inLanguage: 'zh-Hant', url, image: og, publisher: { '@type': 'Organization', name: '台灣浪潮協會', url: 'https://waveintaiwan.com' }, contentLocation: { '@type': 'Place', name: c.county, geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng } } }).replace(/</g, '\\u003c')}</script>
<style>${css}</style>
<link rel="stylesheet" href="../brand/brand.css">
<link rel="icon" href="../brand/icon-32.png" sizes="32x32"><link rel="icon" href="../brand/icon-192.png" sizes="192x192"><link rel="apple-touch-icon" href="../brand/icon-180.png">

</head>
<body>
<header><div class="brand"><a class="brand-logo" href="https://waveintaiwan.com" title="台灣浪潮協會官網"><img src="../brand/logo.png" srcset="../brand/logo.png 1x, ../brand/logo@2x.png 2x" alt="社團法人台灣浪潮協會 Wave in Taiwan" height="44"></a><span class="brand-sub">城鄉觀測</span><a class="lang" href="${EN ? '../../c/' + c.id + '.html' : '../en/c/' + c.id + '.html'}">${EN ? '中文' : 'EN'}</a>　｜　<a href="../">爭議地圖</a>　｜　<a href="../method.html">收錄方法</a>　｜　<a href="../timeline.html">制度時間軸</a></div></header>
<main class="wrap">
  <p class="kicker">${shapeSVG(SHAPE[type] || 'circle', '#5f636b', 14)} ${esc(type)}　<span class="badge" style="background:${STATUS_C[c.status] || '#8a8d93'}">${esc(c.status)}</span></p>
  <h1>${esc(c.name)}</h1>
  <dl class="facts">
    <dt>縣市</dt><dd>${esc(c.county)}</dd>
    ${c.legal ? `<dt>文資身分</dt><dd>${esc(c.legal)}</dd>` : ''}
    ${c.area ? `<dt>面積</dt><dd>${esc(fmtArea(c.area))}${c.area_note ? `<small>${esc(c.area_note)}</small>` : ''}</dd>` : ''}
    ${c.agency ? `<dt>${/古蹟燒|非正式|Heritage Fires|Unrecognized/.test(type) ? '權屬／主管' : '主辦'}</dt><dd>${esc(c.agency)}</dd>` : ''}
    ${c.period ? `<dt>期間</dt><dd>${esc(c.period)}</dd>` : ''}
    <dt>最後查證</dt><dd>${esc(c.verified || '未記錄')}</dd>
  </dl>
  <p><a class="btn" href="../#${esc(c.id)}">在互動地圖上查看位置、範圍與歷年影像 →</a></p>
  <h2>進度</h2><p>${esc(c.summary)}</p>
  <h2>爭議與各方說法</h2><p>${esc(c.controversy || '資料待補。')}</p>
  ${ov.length ? `<h2>範圍內的文化資產</h2><p class="note">依文化部文化資產局公開點位，與本案${esc(ov[0].prec)}比對所得。點位落在範圍內不代表必然受開發影響，請以個案審議資料為準。</p><ul class="ov">${ov.map(o => `<li><a href="${esc(o.url)}" rel="noopener">${esc(o.name)}</a>　${esc(o.lvl || o.cls)}</li>`).join('')}</ul>` : ''}
  ${cr.length ? `<h2>安置與代價</h2><table class="cost"><tbody>${cr.map(r => `<tr><th>${esc(r.key)}</th><td>${esc(r.value)}<small>${esc(r.voice)}${r.as_of ? '・' + esc(r.as_of) : ''}・${src(r.url, r.source)}</small></td></tr>`).join('')}</tbody></table><p class="note">各項數字來自不同時點與口徑，官方與民間說法並列，不加總、不互相換算。</p>` : ''}
  <h2>時間軸</h2>
  ${ev.length ? `<ol class="tl">${ev.map(e => `<li${e.type === '制度' ? ' class="inst"' : ''}><time>${esc(e.date)}</time><span class="ty">${esc(e.type)}</span> ${e.url ? `<a href="${esc(safe(e.url))}" rel="noopener">${esc(e.title)}</a>` : esc(e.title)}</li>`).join('')}</ol>` : '<p class="note">時間軸資料待補。</p>'}
  ${oi.filter(r => r.case === c.id).map(r => `<h2>延伸閱讀</h2><div class="view"><small>公視《我們的島》${r.field ? '島在現場・' : '專題・最近報導 '}${esc(r.latest)}</small><p><b>${esc(r.title)}</b></p><p>${esc(r.summary)}</p><p><a href="https://ourisland.pts.org.tw/content/${esc(r.id)}" rel="noopener">到《我們的島》閱讀${r.field ? "原報導" : "完整專題"} →</a></p><small>摘要由台灣浪潮協會改寫，非原文轉載；著作權屬公共電視《我們的島》。</small></div>`).join('')}
  ${c.wave_view ? `<h2>浪潮觀點</h2><div class="view"><small>協會評析，非事實陳述</small><p>${esc(c.wave_view)}</p></div>` : ''}
  <h2>資料來源</h2>
  <ol class="src">${(c.sources || []).map(s => `<li>${src(s.u, s.t)}</li>`).join('')}</ol>
  <h2>引用與更正</h2>
  <p class="cite">台灣浪潮協會。〈${esc(c.name)}〉，台灣爭議地景地圖。${url}。最後查證 ${esc(c.verified || '')}。</p>
  <p class="note">發現錯誤或有可查證的補充資料，請來信 <a href="mailto:official@waveintaiwan.com?subject=${encodeURIComponent('［更正／補充］' + c.name)}">official@waveintaiwan.com</a>。資料以 CC BY 4.0 授權，可自由引用，請註明出處。</p>
</main>
<footer><img class="foot-mark" src="../brand/logo-mark.png" alt="" width="37" height="28">資料整理：台灣浪潮協會　｜　<a href="../data.html">資料下載與引用</a></footer>
</body>
</html>
`;
    fs.writeFileSync(path.join(out, c.id + '.html'), post(html));
  }
  if (EN) return cases.length;
  const today = new Date().toISOString().slice(0, 10);
  const pages = [[`${SITE}/`, today], [`${SITE}/method.html`, today], [`${SITE}/timeline.html`, today], [`${SITE}/data.html`, today], ...urls];
  fs.writeFileSync(path.join(root, 'docs/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(([u, d]) => `  <url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(root, 'docs/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  return cases.length;
};

// 下載文化部文化資產局開放資料（古蹟、歷史建築、聚落建築群、紀念建築）的點位，存成 data/heritage.tsv
// 來源：https://data.boch.gov.tw/opendata/v2/assetsCase/{1.1,1.2,1.3,1.4}.json（政府資料開放授權條款第1版）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const KIND = { '1.1': '古蹟', '1.2': '歷史建築', '1.3': '聚落建築群', '1.4': '紀念建築' };
(async () => {
  const rows = [];
  for (const [k, kind] of Object.entries(KIND)) {
    let j;
    for (let i = 0; i < 3 && !j; i++) {
      try { const r = await fetch(`https://data.boch.gov.tw/opendata/v2/assetsCase/${k}.json`, { headers: { 'user-agent': 'WaveInTaiwanMap/1.0 (+https://map.waveintaiwan.com)' } }); if (!r.ok) throw new Error('HTTP ' + r.status); j = await r.json(); }
      catch (e) { console.error(k, '第', i + 1, '次失敗', e.message); await new Promise(r => setTimeout(r, 15000)); }
    }
    if (!j) throw new Error('無法下載 ' + kind);
    const arr = Array.isArray(j) ? j : j.data;
    let n = 0;
    for (const x of arr) {
      const lng = +x.longitude, lat = +x.latitude;
      if (!(lng > 118 && lng < 123 && lat > 21 && lat < 27)) continue;
      const city = (() => { try { return JSON.parse(x.addresses)[0].cityName || ''; } catch { return ''; } })();
      rows.push([kind, x.caseId, String(x.caseName).replace(/[\t\n]/g, ' ').trim(), x.assetsClassifyName || '', lng.toFixed(5), lat.toFixed(5), city].join('\t')); n++;
    }
    console.log(kind, arr.length, '筆，有效點位', n);
  }
  fs.writeFileSync(path.join(root, 'data/heritage.tsv'), ['kind\tcaseId\tname\tlevel\tlng\tlat\tcity', ...rows].join('\n') + '\n');
  console.log('共', rows.length, '筆');
})();

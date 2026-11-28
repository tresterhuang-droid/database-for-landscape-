// 第三批：補縣市缺口（雲林、南投、花蓮、澎湖、嘉義市、彰化田中、台南新營）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const cp = path.join(root, 'data/cases.json'), ep = path.join(root, 'data/events.json');
const cases = JSON.parse(fs.readFileSync(cp, 'utf8')), events = JSON.parse(fs.readFileSync(ep, 'utf8'));
const S = (t, u) => ({ t, u });
const WIKI = S('臺灣文化資產火災列表（維基百科，作為母體索引）', 'https://zh.wikipedia.org/wiki/%E8%87%BA%E7%81%A3%E6%96%87%E5%8C%96%E8%B3%87%E7%94%A2%E7%81%AB%E7%81%BD%E5%88%97%E8%A1%A8');
const NOTE = '起火原因以消防鑑定或主管機關說明為準，本站不推定。';
const C = (o) => ({ area: null, area_note: '', agency: '', wave_view: '', ...o });
const add = [
  C({ id: 'fire-huwei-sugar', type: '古蹟燒', name: '虎尾糖廠日式宿舍群連續火災', county: '雲林縣', lat: 23.7085, lng: 120.4330, status: '待查', agency: '台灣糖業公司（產權）',
    period: '2010、2014-05-08、2015-05-11 等多次火災', legal: '台糖產權，火災時列表未記載文資身分',
    summary: '虎尾糖廠日式宿舍群自住戶遷出後長年閒置，接連發生火災。2014年5月8日清晨又一棟燒毀後，整個宿舍區只剩11棟。虎尾鎮長形容宿舍群是雲林縣最具規模與代表性的文化資產；台糖則表示受限經費與法令，由台糖主導開發有困難。',
    controversy: NOTE + '鎮公所與文史團體呼籲台糖與中央提出「護屋政策」。同一宿舍區「幾乎一年一棟在燒」，是空屋閒置與產權單位缺乏維護誘因交互作用的典型。附近的虎尾建國二村也曾數次起火，另列於盤點表。',
    sources: [S('關鍵評論網：虎尾糖廠宿舍又燒 只剩11棟', 'https://www.thenewslens.com/article/3754'), WIKI] }),
  C({ id: 'fire-checheng', type: '古蹟燒', name: '水里車埕日式宿舍火災', county: '南投縣', lat: 23.8330, lng: 120.8550, status: '待查',
    period: '2013 火災', legal: '火災時列表未記載文資身分',
    summary: '南投水里車埕的日式宿舍2013年發生火災。車埕是集集線終點的林業聚落，日式宿舍是聚落風貌的一部分。',
    controversy: NOTE + '本案依火災列表收錄，作為南投縣的對照案例；火災後現況待查，點位為大致位置。', sources: [WIKI] }),
  C({ id: 'fire-hualien-tra', type: '古蹟燒', name: '花蓮市台鐵舊宿舍群連續火災', county: '花蓮縣', lat: 23.9790, lng: 121.6050, status: '待查', agency: '台鐵（產權）',
    period: '2006 民權路；2011 舊火車站；2012 自由路、重慶路', legal: '火災時列表未記載文資身分',
    summary: '花蓮市舊火車站周邊的台鐵宿舍，在2006年至2012年間至少四處起火：民權路、舊火車站一帶、自由路與重慶路。舊站遷移後，周邊宿舍陸續閒置。',
    controversy: NOTE + '多處同類型、同產權的閒置宿舍在數年內接連起火，顯示問題不在單一建物，而在整批宿舍閒置期間缺乏管理。點位標在舊火車站一帶，代表整群宿舍。', sources: [WIKI] }),
  C({ id: 'fire-shoushantang', type: '古蹟燒', name: '田中陳氏壽山堂火災', county: '彰化縣', lat: 23.8580, lng: 120.5800, status: '待查',
    period: '2024-03-10 火災；彰化地院判失火罪', legal: '縣定古蹟',
    summary: '2024年3月10日，鄰居老翁在住處空地燃燒雜草，火勢蔓延到縣定古蹟田中陳氏壽山堂，左側護龍屋頂燒毀、木質牆面碳化，屋內文書燒毀。彰化地院依失火燒毀現有人所在建築物罪判刑2月，可易科罰金。',
    controversy: '本案起火原因已由法院判決確認。彰化縣文化局向文化部文資局申請經費緊急搶修，並依文資法裁罰肇事者。此案是少數起火原因與責任都經司法確認的文資火災。',
    sources: [S('聯合報：燒雜草波及縣定古蹟壽山堂 遭判2月', 'https://udn.com/news/story/7321/8966683')] }),
  C({ id: 'informal-penghu-power', type: '非正式歷史建築', name: '澎湖舊電廠與隆貴公園', county: '澎湖縣', lat: 23.5665, lng: 119.5705, status: '已滅失', agency: '澎湖縣政府',
    period: '文資審議駁回；2019-08-03 拆除', legal: '文資審議駁回登錄歷史建築',
    summary: '澎湖縣政府推動將舊電廠開發為觀光用地，連居民休憩的隆貴公園也納入都市計畫變更範圍。公民團體赴營建署、文化部與監察院陳情。2019年8月3日週末，縣府封閉出入口、以怪手拆除舊電廠機房。',
    controversy: '民團主張這是百年電廠舊址，並質疑兼任文資委員與工地管理者的前縣府顧問未利益迴避；該委員表示審議時已迴避，拆除的機房是1983年興建，文資審議以9比0駁回列為歷史建築。縣府表示動工前已告知村里辦公室，管制出入是為了預防陳抗。',
    sources: [S('公視：澎湖民團陳情 盼保留隆貴公園、電廠舊址', 'https://news.pts.org.tw/article/425656'), S('NOWnews：澎湖舊電廠拆除（2019）', 'https://www.nownews.com/news/3540441'), S('自由時報：澎湖舊電廠遭突襲式拆除', 'https://news.ltn.com.tw/news/life/breakingnews/2872904')] }),
  C({ id: 'informal-chiayi-junyakusho', type: '非正式歷史建築', name: '嘉義郡役所', county: '嘉義市', lat: 23.4795, lng: 120.4495, status: '已滅失', agency: '嘉義市政府',
    period: '2005 提報；2009 文建會逕列暫定古蹟；2010-02 不指定；2010-11-30 拆除', legal: '暫定古蹟後審議不指定',
    summary: '嘉義郡役所位於市政中心北棟大樓預定基地。2005年民間提報古蹟，市府評鑑「暫不予指定」後未再審議。2009年5月文建會逕列暫定古蹟，市府提起訴願；2010年2月市府審議決議不指定，同年11月30日拆除。',
    controversy: '監察院調查指出，市府怠於及早確定郡役所的文資價值，五年間爭議不斷；而原訂的北棟大樓計畫在郡役所拆除後仍未完成，逾18年停在規劃階段。文史團體日後以此案提醒：暫定古蹟不代表最後結論。',
    sources: [S('監察院調查報告（嘉義市政中心北棟大樓）', 'https://cybsbox.cy.gov.tw/CYBSBoxSSL/edoc/download/53977'), S('關鍵評論網：舊嘉義市公所列暫定古蹟（提及郡役所前例）', 'https://www.thenewslens.com/article/23112')] }),
  C({ id: 'informal-xinying-guo', type: '非正式歷史建築', name: '新營太子宮郭宅', county: '台南市', lat: 23.3190, lng: 120.2780, status: '已滅失', agency: '私有',
    period: '列冊追蹤後、進入審議前遭屋主拆除（公視報導）', legal: '列冊追蹤，未進入審議',
    summary: '新營太子宮郭宅經台南市列冊追蹤，卻在進入審議程序前的空窗期被屋主拆除。',
    controversy: '台南市文資處說明，列冊追蹤後須在六個月內進入審議；若已進入審議即視同暫定古蹟，毀損可處高額罰鍰，但郭宅正好在這段空窗期被拆。點位為大致位置。',
    sources: [S('公視：新營太子宮郭宅 甫列冊追蹤即拆除', 'https://news.pts.org.tw/article/410259')] }),
];
const have = new Set(cases.map(c => c.id));
for (const c of add) if (!have.has(c.id)) cases.push(c);
const ev = [
  ['fire-huwei-sugar', '2010', '衝突', '宿舍火災'], ['fire-huwei-sugar', '2014-05-08', '衝突', '又一棟燒毀，剩11棟'], ['fire-huwei-sugar', '2015-05-11', '衝突', '第三次起火'],
  ['fire-checheng', '2013', '衝突', '火災'], ['fire-hualien-tra', '2006', '衝突', '民權路宿舍火災'], ['fire-hualien-tra', '2011', '衝突', '舊火車站宿舍火災'], ['fire-hualien-tra', '2012', '衝突', '自由路、重慶路宿舍火災'],
  ['fire-shoushantang', '2024-03-10', '衝突', '燒雜草延燒，左護龍屋頂燒毀'], ['fire-shoushantang', '2025', '司法', '彰化地院判失火罪2月'],
  ['informal-penghu-power', '2019-08-03', '衝突', '縣府封閉出入口拆除舊電廠機房'],
  ['informal-chiayi-junyakusho', '2005-02-03', '程序', '古蹟評鑑暫不予指定'], ['informal-chiayi-junyakusho', '2009-05-21', '程序', '文建會逕列暫定古蹟'], ['informal-chiayi-junyakusho', '2010-02-08', '程序', '審議決議不指定'], ['informal-chiayi-junyakusho', '2010-11-30', '程序', '拆除完成'],
];
const key = e => e.case + '|' + e.date + '|' + e.title, ek = new Set(events.map(key));
for (const [c, d, t, ti] of ev) { const e = { case: c, date: d, type: t, title: ti, url: '' }; if (!ek.has(key(e))) events.push(e); }
fs.writeFileSync(cp, JSON.stringify(cases, null, 1)); fs.writeFileSync(ep, JSON.stringify(events, null, 1));
console.log(cases.length, 'cases', events.length, 'events');

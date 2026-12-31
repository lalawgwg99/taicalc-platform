export interface ToolCatalogItem {
  href: string;
  label: string;
  desc: string;
  category: string;
  isCore?: boolean;
  scenario?: string;
  cta?: string;
  icon?: string;
  tags?: string[];
  /** 第二層身分標籤（上班族／雇主／自營作業者／退休族），供搜尋與相關工具加權，不佔首頁版面。 */
  audience?: string[];
}

export const toolCatalog: ToolCatalogItem[] = [
  {
    href: '/tools/salary-calculator',
    label: '薪資實拿計算',
    desc: '月薪填進去，勞健保扣多少、實拿多少一次算清',
    category: '領薪水與工作',
    audience: ['上班族', '雇主'],
    isCore: true,
    scenario: '拿到 Offer、談加薪前',
    cta: '先算薪資實拿',
    icon: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    tags: ['薪資', '月薪', '勞保', '健保', 'offer'],
  },
  {
    href: '/tools/income-tax-calculator',
    label: '綜合所得稅試算',
    desc: '年薪與扣除額填一填，五月補繳或退稅先知道',
    category: '報稅',
    audience: ['上班族', '自營作業者'],
    isCore: true,
    scenario: '五月報稅前',
    cta: '先估今年稅額',
    icon: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    tags: ['所得稅', '報稅', '五月', '退稅', '補繳'],
  },
  {
    href: '/tools/dividend-tax-calculator',
    label: '股利課稅選擇試算',
    desc: '股利填進去，合併 8.5% 抵減跟分離 28% 哪個省，一次比給你看',
    category: '報稅',
    audience: ['上班族', '退休族'],
    scenario: '五月報稅前、股利入帳後',
    cta: '比合併跟分離哪個省',
    icon: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    tags: ['股利', '股利所得稅', '股利課稅', '合併計稅', '分離課稅', '28%', '股利抵減', '54C', 'ETF配息'],
  },
  {
    href: '/tools/mortgage-calculator',
    label: '房貸與轉貸試算（含新青安）',
    desc: '月付、總利息與青安 3.0 補貼退場對照；轉貸每月省多少、幾個月回本',
    category: '買房租屋與車',
    audience: ['上班族'],
    isCore: true,
    scenario: '買房、青安3.0申請、換屋試算、銀行推轉貸前',
    cta: '算每月青安3.0房貸',
    icon: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    tags: ['房貸', '青安3.0', '房貸試算', '青安3.0計算機', '40年房貸', '寬限期', '利率補貼', '房貸轉貸', '轉貸試算', '轉貸划算嗎', '轉貸回本'],
  },
  {
    href: '/tools/electricity-calculator',
    label: '電費計算機 | 冷氣電費試算',
    desc: '用電度數填進去，夏月非夏月電費直接算',
    category: '生活費用',
    audience: ['上班族', '退休族'],
    isCore: true,
    scenario: '夏季用電、冷氣開整天、租屋電費核對前',
    cta: '速算冷氣與月電費',
    icon: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    tags: ['電費', '電費計算機', '冷氣電費', '冷氣電費計算機', '台電', '夏月電價', '變頻冷氣', '家電耗電', '節能標章', '每年耗電量'],
  },
  {
    href: '/tools/water-bill-calculator',
    label: '水費計算機 | 台水北水一期水費試算',
    desc: '兩個月用水度數填進去，台水北水一期繳多少直接算',
    category: '生活費用',
    audience: ['上班族', '退休族'],
    scenario: '收到水費帳單、租屋核對水費前',
    cta: '算一期水費多少',
    icon: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    tags: ['水費', '水費計算機', '自來水', '台水', '北水', '水費試算', '一度水多少錢'],
  },
  {
    href: '/tools/aircon-sizing-calculator',
    label: '冷氣選購試算',
    desc: '坪數換 kW，1 級年電費與補助後淨價',
    category: '生活費用',
    audience: ['上班族', '退休族'],
    scenario: '買冷氣前定噸數、比 1 級機型與補助淨價',
    cta: '算該買幾噸',
    icon: '<path d="M12 2v20"/><path d="m4.9 4.9 14.2 14.2"/><path d="M2 12h20"/><path d="m19.1 4.9-14.2 14.2"/>',
    tags: ['冷氣選購', '冷氣噸數', '坪數換噸數', '冷氣幾噸', '變頻冷氣', '1級冷氣', '冷氣補助', '貨物稅退稅', 'CSPF'],
  },
  {
    href: '/tools/split-calculator',
    label: '分帳計算機 | AA制分錢速算',
    desc: '誰付多少填進去，誰轉給誰算好貼 LINE',
    category: '生活費用',
    audience: ['上班族'],
    isCore: true,
    scenario: '聚餐結帳、包車旅遊、團購分款時',
    cta: '速算誰轉給誰多少錢',
    icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tags: ['分帳', '分帳計算機', '分錢', '分錢計算機', 'AA制', '聚餐拆帳', '旅遊分帳'],
  },
  {
    href: '/tools/id-leak-checklist',
    label: '個資外洩查詢與換證清單',
    desc: '官方查詢入口三步驟，換證順序規費帶什麼勾選列印',
    category: '生活費用',
    audience: ['上班族', '退休族'],
    scenario: '查戶籍資料有沒有外洩、換身分證字號前',
    cta: '查官方入口與換證清單',
    icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    tags: ['個資外洩查詢','MyData外洩','戶籍資料外洩','身分證字號變更','換證清單','check.moda.gov.tw'],
  },
  {
    href: '/tools/delivery-income-calculator',
    label: '外送收入計算 (Foodpanda / UberEats)',
    desc: '跑單收入扣成本，實拿與淨時薪',
    category: '領薪水與工作',
    audience: ['自營作業者'],
    tags: ['外送', '外送收入計算', 'foodpanda', 'ubereats', '外送員收入', '時薪淨利'],
  },
  {
    href: '/tools/car-cost-calculator',
    label: '買車總成本',
    desc: '車貸月付、稅費保險折舊，養車每月花多少',
    category: '買房租屋與車',
    audience: ['上班族', '自營作業者'],
    isCore: true,
    scenario: '買車、換車、比較車貸方案前',
    cta: '算真正養車成本',
    tags: ['買車', '車貸', '牌照稅', '燃料費', '公路養管費', '油錢', '電動車', '折舊', '車貸試算', 'APR', '頭期款'],
  },
  {
    href: '/tools/severance-calculator',
    label: '離職結算',
    desc: '資遣費、預告工資、特休折現各領多少',
    category: '領薪水與工作',
    audience: ['上班族'],
    isCore: true,
    scenario: '被資遣、離職交接前',
    cta: '核對應領金額',
    tags: ['離職', '資遣費', '預告工資', '特休', '勞基法'],
  },
  {
    href: '/tools/personal-loan-calculator',
    label: '信貸試算',
    desc: '月付、總利息與 APR，含整合對照',
    category: '存錢投資與還債',
    audience: ['上班族'],
    scenario: '借信貸、整合卡債前',
    cta: '先算月付與 APR',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    tags: ['信貸', '信貸試算', '信用貸款', '總費用年百分率', 'APR', '月付', '開辦費', '整合負債', '貸款'],
  },
  {
    href: '/tools/debt-consolidation-calculator',
    label: '信貸／債務整合',
    desc: '幾筆債整合前後，月付與總利息差多少',
    category: '存錢投資與還債',
    audience: ['上班族'],
    tags: ['信貸', '債務整合', '貸款', '提前清償', '利息'],
  },
  {
    href: '/tools/debt-snowball-avalanche-calculator',
    label: '債務雪球 vs 雪崩試算',
    desc: '多筆債先還哪一筆，雪球與雪崩並排比總利息',
    category: '存錢投資與還債',
    audience: ['上班族'],
    scenario: '同時揹卡費、信貸、車貸，不知道先還哪一筆前',
    cta: '比兩種還法差多少',
    tags: ['債務雪球', '雪崩還款', '先還哪一筆', '卡債', '信貸', '車貸', '還款順序', '循環利率'],
  },
  {
    href: '/tools/student-loan-calculator',
    label: '就學貸款試算',
    desc: '貸多少、幾學期填進去，畢業後每月還多少、寬限期到哪天一次算清',
    category: '存錢投資與還債',
    audience: ['上班族'],
    scenario: '畢業前想知道每月要還多少、還不出來有什麼辦法前',
    cta: '算學貸每月還多少',
    icon: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 10v6"/>',
    tags: ['就學貸款', '學貸', '學貸試算', '學貸月付', '學貸利率', '學貸寬限期', '只繳息', '緩繳', '拉長還款', '畢業還款'],
  },
  {
    href: '/tools/labor-insurance-pension-calculator',
    label: '勞保老年年金',
    desc: '提早領、延後領、一次領，各差多少',
    category: '退休規劃',
    audience: ['上班族', '退休族'],
    tags: ['勞保', '老年年金', '退休', '一次領', '月領', '投保薪資'],
  },
  {
    href: '/tools/national-pension-calculator',
    label: '國民年金老年年金',
    desc: '國保年資填進去，65 歲每月領多少、A 式 B 式哪個高',
    category: '退休規劃',
    audience: ['自營作業者', '退休族'],
    scenario: '沒勞保、只有國保年資，想知道 65 歲能領多少前',
    cta: '算 65 歲每月領多少',
    tags: ['國民年金', '國保', '老年年金', '65 歲', 'A 式', 'B 式', '月領', '退休'],
  },
  {
    href: '/tools/retirement-combined-calculator',
    label: '退休金合併試算',
    desc: '勞保＋勞退＋國保，退休每月合計與缺口',
    category: '退休規劃',
    audience: ['上班族', '退休族'],
    scenario: '想知道退休後每月三筆加起來夠不夠前',
    cta: '算退休每月合計',
    icon: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/>',
    tags: ['退休金試算', '勞保年金', '勞退', '國民年金', '老年年金', '退休缺口', '月領', '退休規劃'],
  },
  {
    href: '/tools/estate-gift-tax-calculator',
    label: '遺產稅／贈與稅',
    desc: '遺產贈與金額填進去，要繳多少稅',
    category: '報稅',
    audience: ['退休族'],
    tags: ['遺產稅', '贈與稅', '免稅額', '繼承', '傳承'],
  },
  {
    href: '/tools/birth-benefits-calculator',
    label: '生小孩三筆錢',
    desc: '月薪填進去，生育給付10萬、產假薪水、留停津貼一次算完',
    category: '家庭照顧',
    audience: ['上班族'],
    scenario: '懷孕或計畫生小孩，想知道三筆錢合計領多少前',
    cta: '算三筆錢合計',
    tags: ['生育給付', '生育補助10萬', '產假薪水', '產假14週', '育嬰留停津貼', '生小孩領多少'],
  },
  {
    href: '/tools/childcare-benefit-calculator',
    label: '育兒補助總額試算',
    desc: '子女數、年齡填進去，每月領多少、出生領到 18 歲總共多少一次算清',
    category: '家庭照顧',
    audience: ['上班族'],
    scenario: '想知道生一個孩子政府一路補助多少、每月實際入帳多少前',
    cta: '算每月領多少',
    tags: ['育兒補助', '成長津貼', '育兒津貼', '托育補助', '幼兒園月繳', '108萬', '生育補助'],
  },
  {
    href: '/tools/parental-benefit-calculator',
    label: '育兒津貼與育嬰留停',
    desc: '雙親留停排法，津貼補助與收入缺口',
    category: '家庭照顧',
    audience: ['上班族'],
    tags: ['育兒津貼', '育嬰留停', '育嬰假', '托育', '生育'],
  },
  {
    href: '/tools/parental-leave-benefit-calculator',
    label: '育嬰留停津貼試算',
    desc: '月薪換級距，留停每月領多少、雙親合計',
    category: '家庭照顧',
    audience: ['上班族', '雇主'],
    scenario: '決定要不要請育嬰留停、排雙親請領順序前',
    cta: '算留停每月領多少',
    tags: ['育嬰留停津貼', '育嬰留職停薪津貼', '育嬰假薪水', '育兒留停津貼', '育嬰留停80%'],
  },
  {
    href: '/tools/long-term-investing-calculator',
    label: '長期投資與資產配置',
    desc: '定期投入扣費用通膨，購買力剩多少',
    category: '存錢投資與還債',
    audience: ['上班族'],
    isCore: true,
    scenario: '開始定期投入、調整資產配置前',
    cta: '檢視長期投資計畫',
    tags: ['長期投資', '指數投資', '資產配置', '複利', 'ETF', '投資紀律'],
  },
  {
    href: '/tools/stock-calculator',
    label: '股票損益試算',
    desc: '買賣價填進去，扣費稅後損益與平衡價；新股抽籤期望值',
    category: '存錢投資與還債',
    audience: ['上班族', '退休族'],
    isCore: true,
    scenario: '買賣前確認損益與最低費用、看到新股申購消息前',
    cta: '算股票損益',
    icon: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    tags: ['股票', '股票損益', '手續費', '證交稅', '當沖', '交易成本', '新股抽籤', '抽籤', '中籤率', 'IPO', '期望值'],
  },
  {
    href: '/tools/overtime-calculator',
    label: '加班費試算',
    desc: '平日休息日假日，加班費各領多少',
    category: '領薪水與工作',
    audience: ['上班族', '雇主'],
    isCore: true,
    scenario: '月底算加班費、跟薪資單核對前',
    cta: '算加班費',
    icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    tags: ['加班費', '加班費計算', '平日加班', '休息日加班', '國定假日', '勞基法'],
  },
  {
    href: '/tools/insurance-calculator',
    label: '勞健保計算',
    desc: '月薪填進去，勞健保自付與雇主負擔',
    category: '領薪水與工作',
    audience: ['上班族', '雇主'],
    isCore: true,
    scenario: '入職、調薪、對薪資單前',
    cta: '算勞健保',
    icon: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    tags: ['勞保', '健保', '勞健保', '保費', '級距', '投保薪資'],
  },
  {
    href: '/tools/labor-pension-calculator',
    label: '勞退試算',
    desc: '雇主 6% 加自提，退休專戶累積多少',
    category: '退休規劃',
    audience: ['上班族', '雇主'],
    isCore: true,
    scenario: '決定要不要自提前',
    cta: '比較自提差異',
    icon: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    tags: ['勞退', '勞工退休金', '自提', '6%提撥', '退休金試算'],
  },
  {
    href: '/tools/retirement-planning',
    label: '退休規劃',
    desc: '完整現金流：三筆退休金加投資，資產幾歲用完',
    category: '退休規劃',
    audience: ['上班族', '退休族'],
    isCore: true,
    scenario: '想一次算清退休夠不夠用前',
    cta: '規劃退休現金流',
    tags: ['退休規劃', '退休金', '勞保', '勞退', '國民年金', '現金流', '資產幾歲用完'],
  },
  {
    href: '/tools/overseas-card-calculator',
    label: '海外刷卡淨回饋試算器',
    desc: '扣 1.5% 手續費，10 張卡淨回饋排行',
    category: '生活費用',
    audience: ['上班族'],
    scenario: '出國前想知道哪張卡刷下去實際拿回多少',
    cta: '比較海外刷卡淨回饋',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    tags: ['海外刷卡', '信用卡回饋', '海外手續費', '日本刷卡'],
  },
  {
    href: '/tools/house-tax-calculator',
    label: '房屋稅 2.0 試算器',
    desc: '評定現值×稅率，2.0 新制年稅額',
    category: '買房租屋與車',
    audience: ['上班族', '退休族'],
    scenario: '多屋族想知道新制下每年多繳多少',
    cta: '試算房屋稅',
    icon: '<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>',
    tags: ['房屋稅', '囤房稅', '自住稅率', '差別稅率'],
  },
  {
    href: '/tools/rent-deduction-calculator',
    label: '租金特別扣除額試算',
    desc: '租金扣除 18 萬上限，實際省稅多少',
    category: '報稅',
    audience: ['上班族'],
    scenario: '五月報稅、房東說申報就漲租時',
    cta: '算租金能省多少稅',
    icon: '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    tags: ['租金特別扣除額', '租金報稅', '房租報稅', '租屋節稅', '租金扣除額'],
  },
  {
    href: '/tools/rent-subsidy-calculator',
    label: '租屋補助試算',
    desc: '資格級別加碼，租金補貼每月領多少',
    category: '買房租屋與車',
    audience: ['上班族'],
    scenario: '租屋想申請租金補貼、簽約前確認資格',
    cta: '算每月可領多少',
    icon: '<path d="m3 10.5 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><circle cx="15.5" cy="15.5" r="2.5"/><path d="m17.3 17.3 1.7 1.7"/>',
    tags: ['租屋補助', '租金補貼', '300億租金補貼', '租屋補助試算', '租金補貼資格', '單身青年', '新婚加碼', '育兒加碼'],
  },
  {
    href: '/tools/etf-dividend-calculator',
    label: 'ETF 配息試算',
    desc: '股數填進去，扣補充保費後實領多少',
    category: '存錢投資與還債',
    audience: ['上班族', '退休族'],
    isCore: true,
    scenario: '除息前確認實拿配息',
    cta: '算 ETF 配息實拿',
    tags: ['ETF配息', '0050配息', '0056配息', '配息率', '補充保費', '股利'],
  },
  {
    href: '/tools/year-end-bonus-calculator',
    label: '年終獎金試算',
    desc: '扣預扣稅與補充保費，年終實拿多少',
    category: '領薪水與工作',
    audience: ['上班族', '雇主'],
    isCore: true,
    scenario: '年終發放前先看實拿',
    cta: '算年終實拿',
    tags: ['年終獎金', '年終扣稅', '年終試算', '預扣稅', '年終實拿'],
  },
  {
    href: '/tools/real-estate-gains-tax-calculator',
    label: '房地合一稅 2.0 試算器',
    desc: '賣房稅額與再持有降稅臨界點',
    category: '買房租屋與車',
    audience: ['上班族', '退休族'],
    scenario: '賣房簽約前先看稅額與臨界點',
    cta: '算賣房要繳多少稅',
    tags: ['房地合一稅', '房地合一稅2.0', '賣房稅', '自用住宅優惠', '持有期間'],
  },
  {
    href: '/tools/freelance-tax-calculator',
    label: '接案報稅試算',
    desc: 'CSV 歸類收入費用，設帳與費用率哪個省稅',
    category: '報稅',
    audience: ['自營作業者'],
    scenario: '接案年底整理帳、5 月報稅前',
    cta: '算設帳省多少稅',
    icon: '<path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M9 15l2 2 4-4"/>',
    tags: ['接案報稅', '執行業務所得', '費用率', '設帳核實', '9A', '9B', '自由工作者報稅', '扣繳', '補退稅'],
  },
  {
    href: '/tools/unemployment-benefit-calculator',
    label: '失業給付試算器',
    desc: '平均投保薪資 60%，每月領多少領多久',
    category: '領薪水與工作',
    audience: ['上班族'],
    scenario: '非自願離職後先算生活費缺口',
    cta: '算每月失業給付',
    tags: ['失業給付', '失業補助', '就業保險', '非自願離職', '失業給付試算'],
  },
  {
    href: '/care/foreign-caregiver',
    label: '外籍看護費用試算',
    desc: '月薪、加班費、就業安定費、健保逐項加上去，雇主每月實付多少',
    category: '家庭照顧',
    audience: ['上班族', '退休族'],
    scenario: '家裡長輩需要全日照顧、考慮請外籍看護前',
    cta: '算每月雇主實付',
    icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tags: ['外籍看護', '外籍看護費用', '就業安定費', '巴氏量表', '80歲免評', '長照'],
  },
  {
    href: '/care/institution-subsidy',
    label: '住宿式機構補助試算',
    desc: '每月最高 15,000、一年最高 18 萬，不看所得，資格與每月缺口一次算清',
    category: '家庭照顧',
    audience: ['退休族'],
    scenario: '長輩要住護理之家或長照機構、簽約前',
    cta: '算機構補助多少',
    icon: '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M12 8v6"/><path d="M9 11h6"/>',
    tags: ['機構補助', '住宿補助', '護理之家', '長照機構', '18萬補助', '長照'],
  },
  {
    href: '/care/home-vs-institution',
    label: '在宅 vs 機構總自付比較',
    desc: '長照補助、耗材、家人請假成本全算進去，兩邊每月差多少',
    category: '家庭照顧',
    audience: ['上班族', '退休族'],
    scenario: '在住家裡跟住機構之間猶豫、家人意見不一時',
    cta: '比兩邊每月總自付',
    icon: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    tags: ['在宅照顧', '機構照顧', '長照費用比較', 'CMS等級', '四包錢', '長照'],
  },
];

export const toolCatalogMap = Object.fromEntries(
  toolCatalog.map(tool => [tool.href, tool])
) as Record<string, ToolCatalogItem>;

export const normalizeToolPath = (path: string): string => {
  const withoutTrailingSlash = path.endsWith('/') && path !== '/' ? path.slice(0, -1) : path;
  return withoutTrailingSlash.endsWith('.html')
    ? withoutTrailingSlash.slice(0, -5)
    : withoutTrailingSlash;
};

export const getToolByHref = (href: string): ToolCatalogItem | undefined => {
  return toolCatalogMap[normalizeToolPath(href)];
};

export const getCoreTools = (): ToolCatalogItem[] => {
  return toolCatalog.filter(tool => tool.isCore);
};

export const getSupportTools = (): ToolCatalogItem[] => {
  return toolCatalog.filter(tool => !tool.isCore);
};

// 首頁完整目錄 7 類人生場景（2026-12-15 分類重排，榮德批准）：
// 領薪水與工作／報稅／退休規劃／買房租屋與車／存錢投資與還債／家庭照顧／生活費用。
// 分類歸屬只寫在這裡，首頁、分類頁、工具頁眉標（category 欄位）全對齊同一套，
// 新工具上線不補這裡就會被測試攔下。規則：每一支 catalog 工具恰好一類、不可遺漏重複。
// 海外刷卡已搬 FunGo365，歸生活費用但首頁不展示（display 過濾），等真機確認後 301。
export interface HomeToolGroup {
  title: string;
  desc: string;
  icon: string;
  /** 分類靜態頁 slug（/category/<slug>），與分組一一對應、唯一。 */
  slug: string;
  hrefs: string[];
  /** 工具頁內的分頁入口（如房貸頁「買房持有成本」tab），不是獨立工具、不計入工具總數。 */
  extraLinks?: { href: string; label: string; desc: string }[];
}

export const homeToolGroups: HomeToolGroup[] = [
  { title: '領薪水與工作', desc: '實拿、勞健保、加班年終、離職失業', icon: 'work', slug: 'work', hrefs: ['/tools/salary-calculator', '/tools/insurance-calculator', '/tools/overtime-calculator', '/tools/year-end-bonus-calculator', '/tools/severance-calculator', '/tools/unemployment-benefit-calculator', '/tools/delivery-income-calculator'] },
  { title: '報稅', desc: '五月報稅、接案、股利、租金扣除', icon: 'tax', slug: 'tax', hrefs: ['/tools/income-tax-calculator', '/tools/freelance-tax-calculator', '/tools/dividend-tax-calculator', '/tools/rent-deduction-calculator', '/tools/estate-gift-tax-calculator'] },
  { title: '退休規劃', desc: '幾歲能退休、勞保勞退國保', icon: 'retire', slug: 'retire', hrefs: ['/tools/retirement-planning', '/tools/retirement-combined-calculator', '/tools/labor-insurance-pension-calculator', '/tools/labor-pension-calculator', '/tools/national-pension-calculator'] },
  { title: '買房租屋與車', desc: '房貸、房屋稅、租屋補助、養車成本', icon: 'house', slug: 'housing', hrefs: ['/tools/mortgage-calculator', '/tools/house-tax-calculator', '/tools/real-estate-gains-tax-calculator', '/tools/rent-subsidy-calculator', '/tools/car-cost-calculator'], extraLinks: [{ href: '/tools/mortgage-calculator?tab=owncost', label: '買房持有成本', desc: '房貸加房屋稅、地價稅、管理費，每月養房多少' }] },
  { title: '存錢投資與還債', desc: '股票、ETF、長期投資、信貸學貸', icon: 'invest', slug: 'money', hrefs: ['/tools/stock-calculator', '/tools/etf-dividend-calculator', '/tools/long-term-investing-calculator', '/tools/personal-loan-calculator', '/tools/debt-consolidation-calculator', '/tools/debt-snowball-avalanche-calculator', '/tools/student-loan-calculator'] },
  { title: '家庭照顧', desc: '育兒補助、留停津貼、長照費用', icon: 'family', slug: 'family', hrefs: ['/tools/birth-benefits-calculator', '/tools/childcare-benefit-calculator', '/tools/parental-benefit-calculator', '/tools/parental-leave-benefit-calculator', '/care/foreign-caregiver', '/care/institution-subsidy', '/care/home-vs-institution'] },
  { title: '生活費用', desc: '電費、水費、分帳、冷氣選購', icon: 'rent', slug: 'life', hrefs: ['/tools/electricity-calculator', '/tools/water-bill-calculator', '/tools/split-calculator', '/tools/aircon-sizing-calculator', '/tools/id-leak-checklist', '/tools/overseas-card-calculator'] },
];

/**
 * 「順便一起算」逐支人工配對（2026-12-25 留客優化 C 路第 5 項）。
 * 以前是同分類照目錄順序硬湊：care 三頁推育兒、股票/ETF 推信貸、
 * 租屋補助推房貸＋買車，全部不對題。改成每支人工配 4 支真的接得上的：
 * 第一個通常與 nextSteps 的「接著算」重疊（ToolLayout 會濾掉重複、
 * 顯示接下來兩支），所以排序要讓第 2、3 支也對題。
 */
export const relatedToolsMap: Record<string, string[]> = {
  '/tools/salary-calculator': ['/tools/income-tax-calculator', '/tools/insurance-calculator', '/tools/overtime-calculator', '/tools/year-end-bonus-calculator'],
  '/tools/income-tax-calculator': ['/tools/dividend-tax-calculator', '/tools/rent-deduction-calculator', '/tools/freelance-tax-calculator', '/tools/salary-calculator'],
  '/tools/dividend-tax-calculator': ['/tools/etf-dividend-calculator', '/tools/stock-calculator', '/tools/income-tax-calculator', '/tools/long-term-investing-calculator'],
  '/tools/mortgage-calculator': ['/tools/house-tax-calculator', '/tools/real-estate-gains-tax-calculator', '/tools/rent-subsidy-calculator', '/tools/estate-gift-tax-calculator'],
  '/tools/electricity-calculator': ['/tools/aircon-sizing-calculator', '/tools/water-bill-calculator', '/tools/split-calculator', '/tools/rent-subsidy-calculator'],
  '/tools/water-bill-calculator': ['/tools/electricity-calculator', '/tools/aircon-sizing-calculator', '/tools/split-calculator', '/tools/rent-deduction-calculator'],
  '/tools/aircon-sizing-calculator': ['/tools/electricity-calculator', '/tools/water-bill-calculator', '/tools/house-tax-calculator', '/tools/split-calculator'],
  '/tools/split-calculator': ['/tools/overseas-card-calculator', '/tools/electricity-calculator', '/tools/rent-deduction-calculator', '/tools/water-bill-calculator'],
  '/tools/delivery-income-calculator': ['/tools/insurance-calculator', '/tools/freelance-tax-calculator', '/tools/salary-calculator', '/tools/overtime-calculator'],
  '/tools/car-cost-calculator': ['/tools/personal-loan-calculator', '/tools/debt-consolidation-calculator', '/tools/electricity-calculator', '/tools/salary-calculator'],
  '/tools/severance-calculator': ['/tools/unemployment-benefit-calculator', '/tools/salary-calculator', '/tools/insurance-calculator', '/tools/labor-pension-calculator'],
  '/tools/personal-loan-calculator': ['/tools/debt-consolidation-calculator', '/tools/debt-snowball-avalanche-calculator', '/tools/car-cost-calculator', '/tools/student-loan-calculator'],
  '/tools/debt-consolidation-calculator': ['/tools/debt-snowball-avalanche-calculator', '/tools/personal-loan-calculator', '/tools/student-loan-calculator', '/tools/car-cost-calculator'],
  '/tools/debt-snowball-avalanche-calculator': ['/tools/debt-consolidation-calculator', '/tools/personal-loan-calculator', '/tools/student-loan-calculator', '/tools/car-cost-calculator'],
  '/tools/student-loan-calculator': ['/tools/salary-calculator', '/tools/personal-loan-calculator', '/tools/debt-consolidation-calculator', '/tools/debt-snowball-avalanche-calculator'],
  '/tools/labor-insurance-pension-calculator': ['/tools/national-pension-calculator', '/tools/labor-pension-calculator', '/tools/retirement-combined-calculator', '/tools/retirement-planning'],
  '/tools/national-pension-calculator': ['/tools/retirement-combined-calculator', '/tools/labor-insurance-pension-calculator', '/tools/labor-pension-calculator', '/tools/retirement-planning'],
  '/tools/retirement-combined-calculator': ['/tools/retirement-planning', '/tools/labor-pension-calculator', '/tools/labor-insurance-pension-calculator', '/tools/national-pension-calculator'],
  '/tools/estate-gift-tax-calculator': ['/tools/long-term-investing-calculator', '/tools/house-tax-calculator', '/tools/real-estate-gains-tax-calculator', '/tools/retirement-planning'],
  '/tools/birth-benefits-calculator': ['/tools/childcare-benefit-calculator', '/tools/parental-leave-benefit-calculator', '/tools/parental-benefit-calculator', '/tools/insurance-calculator'],
  '/tools/childcare-benefit-calculator': ['/tools/parental-benefit-calculator', '/tools/birth-benefits-calculator', '/tools/parental-leave-benefit-calculator', '/tools/rent-subsidy-calculator'],
  '/tools/parental-benefit-calculator': ['/tools/parental-leave-benefit-calculator', '/tools/childcare-benefit-calculator', '/tools/birth-benefits-calculator', '/tools/insurance-calculator'],
  '/tools/parental-leave-benefit-calculator': ['/tools/insurance-calculator', '/tools/parental-benefit-calculator', '/tools/childcare-benefit-calculator', '/tools/salary-calculator'],
  '/tools/long-term-investing-calculator': ['/tools/retirement-combined-calculator', '/tools/etf-dividend-calculator', '/tools/stock-calculator', '/tools/dividend-tax-calculator'],
  '/tools/stock-calculator': ['/tools/dividend-tax-calculator', '/tools/etf-dividend-calculator', '/tools/long-term-investing-calculator', '/tools/income-tax-calculator'],
  '/tools/overtime-calculator': ['/tools/salary-calculator', '/tools/insurance-calculator', '/tools/year-end-bonus-calculator', '/tools/severance-calculator'],
  '/tools/insurance-calculator': ['/tools/salary-calculator', '/tools/overtime-calculator', '/tools/labor-pension-calculator', '/tools/parental-leave-benefit-calculator'],
  '/tools/labor-pension-calculator': ['/tools/labor-insurance-pension-calculator', '/tools/retirement-combined-calculator', '/tools/national-pension-calculator', '/tools/insurance-calculator'],
  '/tools/retirement-planning': ['/tools/retirement-combined-calculator', '/tools/labor-pension-calculator', '/tools/long-term-investing-calculator', '/tools/national-pension-calculator'],
  '/tools/overseas-card-calculator': ['/tools/split-calculator', '/tools/long-term-investing-calculator', '/tools/etf-dividend-calculator', '/tools/stock-calculator'],
  '/tools/house-tax-calculator': ['/tools/real-estate-gains-tax-calculator', '/tools/mortgage-calculator', '/tools/rent-deduction-calculator', '/tools/estate-gift-tax-calculator'],
  '/tools/rent-deduction-calculator': ['/tools/income-tax-calculator', '/tools/rent-subsidy-calculator', '/tools/split-calculator', '/tools/salary-calculator'],
  '/tools/rent-subsidy-calculator': ['/tools/rent-deduction-calculator', '/tools/split-calculator', '/tools/electricity-calculator', '/tools/water-bill-calculator'],
  '/tools/etf-dividend-calculator': ['/tools/stock-calculator', '/tools/dividend-tax-calculator', '/tools/long-term-investing-calculator', '/tools/income-tax-calculator'],
  '/tools/year-end-bonus-calculator': ['/tools/income-tax-calculator', '/tools/salary-calculator', '/tools/insurance-calculator', '/tools/overtime-calculator'],
  '/tools/real-estate-gains-tax-calculator': ['/tools/rent-subsidy-calculator', '/tools/house-tax-calculator', '/tools/mortgage-calculator', '/tools/estate-gift-tax-calculator'],
  '/tools/freelance-tax-calculator': ['/tools/income-tax-calculator', '/tools/insurance-calculator', '/tools/delivery-income-calculator', '/tools/salary-calculator'],
  '/tools/unemployment-benefit-calculator': ['/tools/delivery-income-calculator', '/tools/severance-calculator', '/tools/salary-calculator', '/tools/insurance-calculator'],
  '/care/foreign-caregiver': ['/care/home-vs-institution', '/care/institution-subsidy', '/tools/split-calculator', '/tools/insurance-calculator'],
  '/care/institution-subsidy': ['/care/home-vs-institution', '/care/foreign-caregiver', '/tools/split-calculator', '/tools/retirement-combined-calculator'],
  '/care/home-vs-institution': ['/care/institution-subsidy', '/care/foreign-caregiver', '/tools/split-calculator', '/tools/insurance-calculator'],
  '/tools/id-leak-checklist': ['/tools/salary-calculator', '/tools/insurance-calculator', '/tools/income-tax-calculator', '/tools/split-calculator'],
};

export const getRelatedTools = (currentHref: string, limit = 4): ToolCatalogItem[] => {
  const currentPath = normalizeToolPath(currentHref);
  const curated = (relatedToolsMap[currentPath] ?? [])
    .filter((href) => href !== currentPath)
    .map((href) => getToolByHref(href))
    .filter((tool): tool is ToolCatalogItem => Boolean(tool));
  if (curated.length >= limit) return curated.slice(0, limit);
  // 配對表沒涵蓋的新工具：退回同分類補齊，不讓區塊開天窗
  const currentTool = getToolByHref(currentHref);
  const fallback = toolCatalog.filter(
    (tool) =>
      tool.href !== currentPath &&
      tool.category === currentTool?.category &&
      !curated.some((relatedTool) => relatedTool.href === tool.href),
  );
  return [...curated, ...fallback].slice(0, limit);
};

// 算完下一步（2026-12-10 第一層第 13 項）：每支工具結果區最下方只放一條，
// 一句話＋一個連結，人工配對。配對是一條條算出來的旅程，不是演算法推的：
// 薪資稅務、居住、工作收入、貸款、家庭、退休投資六條線，各自收斂到終點，
// 全圖無循環（任一條鏈走到底一定停在終點，不會繞回來）。
// 終點有兩支不顯示下一步：/tools/retirement-planning 與債務雪球頁，
// 它們只當別人的終點。0 點擊工具（GSC 90 天：租屋補助、信貸、冷氣選購）
// 都至少拿到一個入口：租屋補助←房地合一稅、信貸←買車總成本、冷氣選購←電費。
export interface NextStep {
  /** 下一支工具的 href（必為 toolCatalog 內的頁面） */
  href: string;
  /** 一句話眉批：只講「為什麼現在要算下一支」，不推銷、不寫「你應該」 */
  text: string;
}

export const nextSteps: Record<string, NextStep> = {
  // 薪資稅務線：薪資 → 綜所稅 → 股利課稅 → ETF 配息 → 股票損益 → 長期投資 → 退休合併 → 退休規劃
  '/tools/salary-calculator': {
    href: '/tools/income-tax-calculator',
    text: '實拿算出來了，五月報稅會扣多少，先知道才不會嚇一跳。',
  },
  '/tools/income-tax-calculator': {
    href: '/tools/dividend-tax-calculator',
    text: '手上有股利的話，報稅方式選錯會多繳，合併跟分離先比一次。',
  },
  '/tools/dividend-tax-calculator': {
    href: '/tools/etf-dividend-calculator',
    text: '課稅方式選好了，除息那天實際會進帳多少，再對一次。',
  },
  '/tools/etf-dividend-calculator': {
    href: '/tools/stock-calculator',
    text: '配息實領多少知道了，賣出的那筆扣費扣稅後賺還是賠，接著算。',
  },
  '/tools/stock-calculator': {
    href: '/tools/long-term-investing-calculator',
    text: '這一筆損益算完了，錢放著長期投入、扣掉通膨還剩多少，再看遠一點。',
  },
  // 工作收入線：加班／外送／離職／年終／接案 → 各自回到薪資、保費或下一筆收入
  '/tools/overtime-calculator': {
    href: '/tools/salary-calculator',
    text: '加班費算好了，連同月薪一起看，這個月實拿到底多少。',
  },
  '/tools/delivery-income-calculator': {
    href: '/tools/insurance-calculator',
    text: '跑單沒有公司幫你保，勞健保每個月要自己繳多少，先算起來。',
  },
  '/tools/severance-calculator': {
    href: '/tools/unemployment-benefit-calculator',
    text: '離職結算領多少知道了，接下來每個月失業給付能領多少、領多久，接著看。',
  },
  '/tools/unemployment-benefit-calculator': {
    href: '/tools/delivery-income-calculator',
    text: '失業給付能領多久知道了，空檔跑外送補收入，淨時薪多少先算。',
  },
  '/tools/year-end-bonus-calculator': {
    href: '/tools/income-tax-calculator',
    text: '年終實拿多少知道了，這筆算進全年收入，五月報稅會差多少。',
  },
  '/tools/freelance-tax-calculator': {
    href: '/tools/income-tax-calculator',
    text: '接案那筆稅算完了，併進全年收入，五月綜所稅還要補多少。',
  },
  // 居住線：房貸 → 房屋稅 → 房地合一稅 → 租屋補助 → 租金扣除額 → 綜所稅
  '/tools/mortgage-calculator': {
    href: '/tools/house-tax-calculator',
    text: '月付算出來了，別忘了每年還有一筆房屋稅要繳。',
  },
  '/tools/house-tax-calculator': {
    href: '/tools/real-estate-gains-tax-calculator',
    text: '每年房屋稅知道了，哪天要賣房的話，稅跟降稅臨界點先看。',
  },
  '/tools/real-estate-gains-tax-calculator': {
    href: '/tools/rent-subsidy-calculator',
    text: '賣房稅算完了，賣掉先租房的話，租金補貼每月能領多少。',
  },
  '/tools/rent-subsidy-calculator': {
    href: '/tools/rent-deduction-calculator',
    text: '補助每月領多少知道了，報稅時租金扣除額還能再省一筆，別只領一邊。',
  },
  '/tools/rent-deduction-calculator': {
    href: '/tools/income-tax-calculator',
    text: '租金能省多少稅知道了，回到綜所稅看總帳，五月到底補還是退。',
  },
  // 生活線：水費 → 電費 → 冷氣選購 → 退休金合併；分帳 → 海外刷卡 → 退休金合併
  '/tools/water-bill-calculator': {
    href: '/tools/electricity-calculator',
    text: '水費一期繳多少知道了，電費那張帳單接著對，兩張加起來才是每月水電。',
  },
  '/tools/electricity-calculator': {
    href: '/tools/aircon-sizing-calculator',
    text: '電費這麼高，冷氣換一級、噸數買對，一年能省多少算給你看。',
  },
  '/tools/aircon-sizing-calculator': {
    href: '/tools/retirement-combined-calculator',
    text: '冷氣挑好了，家裡更大的帳——退休每月三筆加起來夠不夠——在這裡一次算清。',
  },
  '/tools/split-calculator': {
    href: '/tools/overseas-card-calculator',
    text: '出國玩一起分帳，刷哪張卡回饋扣掉手續費還剩多少，先排一次。',
  },
  '/tools/overseas-card-calculator': {
    href: '/tools/retirement-combined-calculator',
    text: '哪張卡刷最划算知道了，出國回來，退休那本大帳在這裡一次算清。',
  },
  // 貸款線：買車總成本 → 信貸 → 債務整合 → 債務雪球（終點）
  '/tools/car-cost-calculator': {
    href: '/tools/personal-loan-calculator',
    text: '養車一個月花多少心裡有數了，借錢買車的話，月付跟總利息先比一次。',
  },
  '/tools/personal-loan-calculator': {
    href: '/tools/debt-consolidation-calculator',
    text: '一筆借下來月付多少知道了，手上還有別筆債的話，整合成一筆差多少。',
  },
  '/tools/debt-consolidation-calculator': {
    href: '/tools/debt-snowball-avalanche-calculator',
    text: '整合成一筆划不划算知道了，接下來先還哪一筆，兩種還法並排比給你看。',
  },
  // 學貸線：學貸 → 薪資實拿（畢業後第一份薪水夠不夠繳月付）
  '/tools/student-loan-calculator': {
    href: '/tools/salary-calculator',
    text: '月付算出來了，畢業後第一份薪水實拿多少，先算一次才知道繳不繳得起。',
  },
  // 家庭線：育兒補助總額 → 育兒津貼 → 留停津貼 → 勞健保 → 薪資實拿
  '/tools/birth-benefits-calculator': {
    href: '/tools/childcare-benefit-calculator',
    text: '生小孩三筆錢知道了，孩子出生後每月育兒津貼領多少、領到 18 歲總共多少，接著算。',
  },
  '/tools/childcare-benefit-calculator': {
    href: '/tools/parental-benefit-calculator',
    text: '總額知道了，雙親留停怎麼排、每月實際領多少，再細算一次。',
  },
  '/tools/parental-benefit-calculator': {
    href: '/tools/parental-leave-benefit-calculator',
    text: '雙親怎麼排知道了，每個月實際能領多少，換成級距再算一次。',
  },
  '/tools/parental-leave-benefit-calculator': {
    href: '/tools/insurance-calculator',
    text: '津貼每月領多少知道了，留停期間勞健保還要自己繳多少，別漏算。',
  },
  '/tools/insurance-calculator': {
    href: '/tools/salary-calculator',
    text: '保費扣多少知道了，回到月薪看一次，實拿剩多少。',
  },
  // 退休線：勞退 → 勞保年金 → 國民年金 → 退休合併 → 退休規劃（終點）
  '/tools/labor-pension-calculator': {
    href: '/tools/labor-insurance-pension-calculator',
    text: '勞退專戶累積多少知道了，勞保年金那筆接著對，兩邊加起來才完整。',
  },
  '/tools/labor-insurance-pension-calculator': {
    href: '/tools/national-pension-calculator',
    text: '勞保那筆算好了，國保那筆別漏掉，65 歲每月領多少也在這裡。',
  },
  '/tools/national-pension-calculator': {
    href: '/tools/retirement-combined-calculator',
    text: '勞保、國保都算過了，再加勞退，三筆合起來每月到底有多少。',
  },
  '/tools/retirement-combined-calculator': {
    href: '/tools/retirement-planning',
    text: '三筆加起來夠不夠知道了，資產幾歲會用完、要不要多存一點，這裡接著算。',
  },
  '/tools/long-term-investing-calculator': {
    href: '/tools/retirement-combined-calculator',
    text: '長期投入的購買力算出來了，退休後三筆加起來每月夠不夠，接著對。',
  },
  '/tools/estate-gift-tax-calculator': {
    href: '/tools/long-term-investing-calculator',
    text: '稅算完了，留下來的錢放著不動會被通膨吃掉，長期放著會變怎樣先看。',
  },
  // 長照線（2026-12-14 CarePilot 核心搬入）：外看 → 在宅vs機構 → 機構補助 → 家人分攤
  '/care/foreign-caregiver': {
    href: '/care/home-vs-institution',
    text: '外籍看護每月要付多少知道了，跟住機構比起來哪邊省，接著比。',
  },
  '/care/home-vs-institution': {
    href: '/care/institution-subsidy',
    text: '兩邊差多少算出來了，機構補助每年實際能領多少，再對一次。',
  },
  '/care/institution-subsidy': {
    href: '/tools/split-calculator',
    text: '補助缺口算出來了，兄弟姊妹一起出錢的話，每人分多少先講好。',
  },
  '/tools/id-leak-checklist': {
    href: '/tools/insurance-calculator',
    text: '證件換完了，勞健保自付多少順便對一次。',
  },
  // 終點（不顯示下一步）：/tools/retirement-planning、/tools/debt-snowball-avalanche-calculator
};

export interface ResolvedNextStep extends NextStep {
  label: string;
}

export const getNextStep = (currentHref: string): ResolvedNextStep | undefined => {
  const currentPath = normalizeToolPath(currentHref);
  const step = nextSteps[currentPath];
  if (!step) return undefined;
  const target = getToolByHref(step.href);
  if (!target) return undefined;
  return { ...step, label: target.label };
};

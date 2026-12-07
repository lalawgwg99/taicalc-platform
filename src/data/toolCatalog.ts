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
}

export const toolCatalog: ToolCatalogItem[] = [
  {
    href: '/tools/salary-calculator',
    label: '薪資實拿計算',
    desc: '月薪實拿、勞健保、可存金額。',
    category: '薪資與稅務',
    isCore: true,
    scenario: '拿到 Offer、談加薪前',
    cta: '先算薪資實拿',
    icon: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    tags: ['薪資', '月薪', '勞保', '健保', 'offer'],
  },
  {
    href: '/tools/income-tax-calculator',
    label: '綜合所得稅試算',
    desc: '先看補繳或退稅。',
    category: '薪資與稅務',
    isCore: true,
    scenario: '五月報稅前',
    cta: '先估今年稅額',
    icon: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    tags: ['所得稅', '報稅', '五月', '退稅', '補繳'],
  },
  {
    href: '/tools/mortgage-calculator',
    label: '2026 房貸試算 (青安3.0版)',
    desc: '40年期、5年寬限期、利率補貼與月付金壓力對照。',
    category: '居住與房產',
    isCore: true,
    scenario: '買房、青安3.0申請、換屋試算前',
    cta: '算每月青安3.0房貸',
    icon: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    tags: ['房貸', '青安3.0', '房貸試算', '青安3.0計算機', '40年房貸', '寬限期', '利率補貼'],
  },
  {
    href: '/tools/electricity-calculator',
    label: '電費計算機 | 冷氣電費試算',
    desc: '台電夏月/非夏月累進電價與冷氣噸數用電速算。',
    category: '居住與房產',
    isCore: true,
    scenario: '夏季用電、冷氣開整天、租屋電費核對前',
    cta: '速算冷氣與月電費',
    icon: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    tags: ['電費', '電費計算機', '冷氣電費', '冷氣電費計算機', '台電', '夏月電價', '變頻冷氣', '家電耗電', '節能標章', '每年耗電量'],
  },
  {
    href: '/tools/aircon-sizing-calculator',
    label: '冷氣選購試算',
    desc: '坪數換噸數、1 級年電費與補助後淨價。',
    category: '生活工具',
    scenario: '買冷氣前定噸數、比 1 級機型與補助淨價',
    cta: '算該買幾噸',
    icon: '<path d="M12 2v20"/><path d="m4.9 4.9 14.2 14.2"/><path d="M2 12h20"/><path d="m19.1 4.9-14.2 14.2"/>',
    tags: ['冷氣選購', '冷氣噸數', '坪數換噸數', '冷氣幾噸', '變頻冷氣', '1級冷氣', '冷氣補助', '貨物稅退稅', 'CSPF'],
  },
  {
    href: '/tools/split-calculator',
    label: '分帳計算機 | AA制分錢速算',
    desc: '聚餐旅遊多人拆帳，自動產生最少轉帳次數與LINE複製文字。',
    category: '生活工具',
    isCore: true,
    scenario: '聚餐結帳、包車旅遊、團購分款時',
    cta: '速算誰轉給誰多少錢',
    icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tags: ['分帳', '分帳計算機', '分錢', '分錢計算機', 'AA制', '聚餐拆帳', '旅遊分帳'],
  },
  {
    href: '/tools/delivery-income-calculator',
    label: '外送收入計算 (Foodpanda / UberEats)',
    desc: '扣除油錢、折舊與耗損後的跑單實拿淨薪資。',
    category: '工作與收入',
    tags: ['外送', '外送收入計算', 'foodpanda', 'ubereats', '外送員收入', '時薪淨利'],
  },
  {
    href: '/tools/car-cost-calculator',
    label: '買車總成本',
    desc: '車貸、牌照稅、公路養管費與折舊。',
    category: '交通與購車',
    isCore: true,
    scenario: '買車、換車前',
    cta: '算真正養車成本',
    tags: ['買車', '車貸', '牌照稅', '燃料費', '公路養管費', '油錢', '電動車', '折舊'],
  },
  {
    href: '/tools/severance-calculator',
    label: '離職結算',
    desc: '資遣費、預告工資、特休與薪資。',
    category: '工作與收入',
    isCore: true,
    scenario: '被資遣、離職交接前',
    cta: '核對應領金額',
    tags: ['離職', '資遣費', '預告工資', '特休', '勞基法'],
  },
  {
    href: '/tools/personal-loan-calculator',
    label: '信貸試算',
    desc: '每月還款、總利息與總費用年百分率（APR），含整合對照。',
    category: '貸款與債務',
    scenario: '借信貸、整合卡債前',
    cta: '先算月付與 APR',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    tags: ['信貸', '信貸試算', '信用貸款', '總費用年百分率', 'APR', '月付', '開辦費', '整合負債', '貸款'],
  },
  {
    href: '/tools/car-loan-calculator',
    label: '車貸試算',
    desc: '車價扣頭期款後算每月還款、總利息與總費用年百分率（APR）。',
    category: '貸款與債務',
    scenario: '買車貸款、比較頭期款前',
    cta: '先算月付與 APR',
    icon: '<path d="M5 17h14M6.5 17l1.6-5.2A2 2 0 0 1 10 10.4h4a2 2 0 0 1 1.9 1.4L17.5 17"/><circle cx="7.5" cy="17.5" r="1.6"/><circle cx="16.5" cy="17.5" r="1.6"/>',
    tags: ['車貸', '車貸試算', '汽車貸款', '頭期款', '貸款成數', '總費用年百分率', 'APR', '月付', '新車貸款', '中古車貸款'],
  },
  {
    href: '/tools/debt-consolidation-calculator',
    label: '信貸／債務整合',
    desc: '月付、總利息與提前清償比較。',
    category: '貸款與債務',
    tags: ['信貸', '債務整合', '貸款', '提前清償', '利息'],
  },
  {
    href: '/tools/labor-insurance-pension-calculator',
    label: '勞保老年年金',
    desc: '退休年齡、一次領與月領比較。',
    category: '投資與退休',
    tags: ['勞保', '老年年金', '退休', '一次領', '月領', '投保薪資'],
  },
  {
    href: '/tools/retirement-combined-calculator',
    label: '退休金合併試算',
    desc: '勞保年金＋勞退專戶＋國民年金，合計月領與退休缺口一次算。',
    category: '投資與退休',
    scenario: '想知道退休後每月三筆加起來夠不夠前',
    cta: '算退休每月合計',
    icon: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/>',
    tags: ['退休金試算', '勞保年金', '勞退', '國民年金', '老年年金', '退休缺口', '月領', '退休規劃'],
  },
  {
    href: '/tools/estate-gift-tax-calculator',
    label: '遺產稅／贈與稅',
    desc: '115 年免稅額、扣除額與累進稅率。',
    category: '薪資與稅務',
    tags: ['遺產稅', '贈與稅', '免稅額', '繼承', '傳承'],
  },
  {
    href: '/tools/parental-benefit-calculator',
    label: '育兒津貼與育嬰留停',
    desc: '雙親給付、補助與收入缺口。',
    category: '家庭與育兒',
    tags: ['育兒津貼', '育嬰留停', '育嬰假', '托育', '生育'],
  },
  {
    href: '/tools/long-term-investing-calculator',
    label: '長期投資與資產配置',
    desc: '投入、成本、通膨與下跌情境一次檢視。',
    category: '投資與退休',
    isCore: true,
    scenario: '開始定期投入、調整資產配置前',
    cta: '檢視長期投資計畫',
    tags: ['長期投資', '指數投資', '資產配置', '複利', 'ETF', '投資紀律'],
  },
  {
    href: '/tools/stock-calculator',
    label: '股票損益試算',
    desc: '手續費、證交稅、當沖與損益平衡價。',
    category: '投資與退休',
    isCore: true,
    scenario: '買賣前確認損益與最低費用',
    cta: '算股票損益',
    icon: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    tags: ['股票', '股票損益', '手續費', '證交稅', '當沖', '交易成本'],
  },
  {
    href: '/tools/ipo-lottery-calculator',
    label: '新股抽籤試算',
    desc: '中籤率×價差期望值，該不該抽先算。',
    category: '投資與退休',
    isCore: true,
    scenario: '看到新股申購消息、猶豫要不要抽之前',
    cta: '算這檔該不該抽',
    icon: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    tags: ['新股抽籤', '抽籤', '中籤率', 'IPO', '新股申購', '破發', '期望值'],
  },
  {
    href: '/tools/overtime-calculator',
    label: '加班費試算',
    desc: '平日、休息日、國定假日加班費。',
    category: '工作與收入',
    isCore: true,
    scenario: '月底算加班費、跟薪資單核對前',
    cta: '算加班費',
    icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    tags: ['加班費', '加班費計算', '平日加班', '休息日加班', '國定假日', '勞基法'],
  },
  {
    href: '/tools/insurance-calculator',
    label: '勞健保計算',
    desc: '勞保、健保保費與級距對照。',
    category: '薪資與稅務',
    isCore: true,
    scenario: '入職、調薪、對薪資單前',
    cta: '算勞健保',
    icon: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    tags: ['勞保', '健保', '勞健保', '保費', '級距', '投保薪資'],
  },
  {
    href: '/tools/labor-pension-calculator',
    label: '勞退試算',
    desc: '雇主 6% 提撥與勞工自提效益。',
    category: '投資與退休',
    isCore: true,
    scenario: '決定要不要自提前',
    cta: '比較自提差異',
    icon: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    tags: ['勞退', '勞工退休金', '自提', '6%提撥', '退休金試算'],
  },
  {
    href: '/tools/subscription-tracker',
    label: '訂閱管家 | 別再被自動續訂扣錢',
    desc: '記錄每筆訂閱扣款日與最晚取消日，3 天前紅色警示。',
    category: '投資與退休',
    icon: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="8" x2="8" y1="3" y2="7"/><line x1="16" x2="16" y1="3" y2="7"/><line x1="3" x2="21" y1="10" y2="10"/><circle cx="12" cy="15" r="2.5"/><line x1="12" x2="12" y1="15" y2="13.5"/>',
    tags: ['訂閱管理', '自動續訂', '取消訂閱', '訂閱追蹤', '扣款提醒', '訂閱管家', '試用期'],
  },
  {
    href: '/nestegg',
    label: 'NestEgg 退休現金流規劃',
    desc: '勞保、國保、勞退與投資一起算，資產幾歲用完一次看清。',
    category: '投資與退休',
    isCore: true,
    scenario: '想一次算清退休夠不夠用前',
    cta: '規劃退休現金流',
    tags: ['退休規劃', '退休金', '勞保', '勞退', '國民年金', '現金流', 'NestEgg'],
  },
  {
    href: '/tools/overseas-card-calculator',
    label: '海外刷卡淨回饋試算器',
    desc: '回饋扣掉 1.5% 海外手續費才是淨回饋。輸入消費金額與目的地，比較 10 張主流卡的淨回饋排行。',
    category: '投資與退休',
    scenario: '出國前想知道哪張卡刷下去實際拿回多少',
    cta: '比較海外刷卡淨回饋',
    icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    tags: ['海外刷卡', '信用卡回饋', '海外手續費', '日本刷卡'],
  },
  {
    href: '/tools/refinance-calculator',
    label: '房貸轉貸損益平衡試算',
    desc: '轉貸每月省多少、幾個月回本、總利息差。',
    category: '居住與房產',
    scenario: '銀行推轉貸、利率降了想換約時',
    cta: '算轉貸幾個月回本',
    icon: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    tags: ['房貸轉貸', '轉貸試算', '轉貸成本', '轉貸違約金', '轉貸划算嗎'],
  },
  {
    href: '/tools/house-tax-calculator',
    label: '房屋稅 2.0 試算器',
    desc: '房屋評定現值乘稅率就是年稅額。自住 1.2%、單一自住 1.0%；非自住全國歸戶全數累進，六都 3.2% 起、7 戶以上 4.8%。',
    category: '居住與房產',
    scenario: '多屋族想知道新制下每年多繳多少',
    cta: '試算房屋稅',
    icon: '<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>',
    tags: ['房屋稅', '囤房稅', '自住稅率', '差別稅率'],
  },
  {
    href: '/tools/rent-deduction-calculator',
    label: '租金特別扣除額試算',
    desc: '租金扣除上限 18 萬，算實際省稅與房東漲租損益平衡。',
    category: '薪資與稅務',
    scenario: '五月報稅、房東說申報就漲租時',
    cta: '算租金能省多少稅',
    icon: '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    tags: ['租金特別扣除額', '租金報稅', '房租報稅', '租屋節稅', '租金扣除額'],
  },
  {
    href: '/tools/rent-subsidy-calculator',
    label: '租屋補助試算',
    desc: '300 億租金補貼資格、級別與加碼後每月金額。',
    category: '居住與房產',
    scenario: '租屋想申請租金補貼、簽約前確認資格',
    cta: '算每月可領多少',
    icon: '<path d="m3 10.5 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><circle cx="15.5" cy="15.5" r="2.5"/><path d="m17.3 17.3 1.7 1.7"/>',
    tags: ['租屋補助', '租金補貼', '300億租金補貼', '租屋補助試算', '租金補貼資格', '單身青年', '新婚加碼', '育兒加碼'],
  },
  {
    href: '/tools/etf-dividend-calculator',
    label: 'ETF 配息試算',
    desc: '配息總額、補充保費 2.11% 與年化配息率。',
    category: '投資與退休',
    isCore: true,
    scenario: '除息前確認實拿配息',
    cta: '算 ETF 配息實拿',
    tags: ['ETF配息', '0050配息', '0056配息', '配息率', '補充保費', '股利'],
  },
  {
    href: '/tools/year-end-bonus-calculator',
    label: '年終獎金試算',
    desc: '5% 預扣稅、補充保費與實拿金額。',
    category: '工作與收入',
    isCore: true,
    scenario: '年終發放前先看實拿',
    cta: '算年終實拿',
    tags: ['年終獎金', '年終扣稅', '年終試算', '預扣稅', '年終實拿'],
  },
  {
    href: '/tools/real-estate-gains-tax-calculator',
    label: '房地合一稅 2.0 試算器',
    desc: '賣房課稅所得與應納稅額，附再持有幾個月稅率降一級的臨界點與自用優惠試算。',
    category: '居住與房產',
    scenario: '賣房簽約前先看稅額與臨界點',
    cta: '算賣房要繳多少稅',
    tags: ['房地合一稅', '房地合一稅2.0', '賣房稅', '自用住宅優惠', '持有期間'],
  },
  {
    href: '/tools/unemployment-benefit-calculator',
    label: '失業給付試算器',
    desc: '離職前 6 個月平均月投保薪資 60%，算每月給付、最長月數與領滿總額。',
    category: '薪資與稅務',
    scenario: '非自願離職後先算生活費缺口',
    cta: '算每月失業給付',
    tags: ['失業給付', '失業補助', '就業保險', '非自願離職', '失業給付試算'],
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

export const getRelatedTools = (currentHref: string, limit = 4): ToolCatalogItem[] => {
  const currentTool = getToolByHref(currentHref);
  const currentPath = normalizeToolPath(currentHref);

  // 贏家互連：四個贏家頁的前兩位固定放另外兩個贏家（輪流錯開，避免四頁順序完全相同）
  const WINNER_CROSS_LINKS: Record<string, string[]> = {
    '/tools/split-calculator': ['/tools/delivery-income-calculator', '/tools/electricity-calculator'],
    '/tools/delivery-income-calculator': ['/tools/electricity-calculator', '/tools/salary-calculator'],
    '/tools/electricity-calculator': ['/tools/salary-calculator', '/tools/split-calculator'],
    '/tools/salary-calculator': ['/tools/split-calculator', '/tools/delivery-income-calculator'],
  };
  const winnerLinks = (WINNER_CROSS_LINKS[currentPath] ?? [])
    .map((href) => getToolByHref(href))
    .filter((tool): tool is ToolCatalogItem => Boolean(tool));

  // 買房置產 4 支的相關工具不推薦電費計算機：它雖同屬「居住與房產」分類，
  // 主題是水電帳單、與買房決策無關，4 支頁面長期誤導使用者點去不相關的工具。
  const BUY_HOUSE_TOOL_HREFS = new Set([
    '/tools/mortgage-calculator',
    '/tools/refinance-calculator',
    '/tools/house-tax-calculator',
    '/tools/real-estate-gains-tax-calculator',
  ]);
  const isBuyHousePage = BUY_HOUSE_TOOL_HREFS.has(currentPath);

  const sameCategoryTools = currentTool
    ? toolCatalog.filter(
        tool =>
          tool.href !== currentPath &&
          tool.category === currentTool.category &&
          !(isBuyHousePage && tool.href === '/tools/electricity-calculator'),
      )
    : [];
  const remainingTools = toolCatalog.filter(
    tool =>
      tool.href !== currentPath &&
      !sameCategoryTools.some(relatedTool => relatedTool.href === tool.href)
  );

  const merged = [...winnerLinks, ...sameCategoryTools, ...remainingTools];
  const deduped = merged.filter(
    (tool, index) => merged.findIndex((t) => t.href === tool.href) === index
  );
  return deduped.slice(0, limit);
};

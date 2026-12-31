// 首頁搜尋同義詞字典（2026-12-10，依 DESIGN.md 第三節對照表）。
// 搜尋時先比對同義詞（query 含關鍵字，或關鍵字含 query），該條工具排前面，
// 再比對 label／desc／category／tags。
// 已下架的不在這裡：海外刷卡（已搬 FunGo365）、訂閱管家（已搬獨立站）。
// 每條映射的 href 必須是 toolCatalog 裡的真連結（見 homeSearchSynonyms.test.ts）。

export interface HomeSearchSynonym {
  /** 使用者說法（比對時不分大小寫）。 */
  keywords: string[];
  /** 對應工具 href（toolCatalog 真連結）。 */
  hrefs: string[];
}

export const homeSearchSynonyms: HomeSearchSynonym[] = [
  { keywords: ['個資外洩','外洩查詢','MyData','換身分證','換證'], hrefs: ['/tools/id-leak-checklist'] },
  { keywords: ['薪水', '月薪', '實拿', '扣完剩多少'], hrefs: ['/tools/salary-calculator'] },
  { keywords: ['冷氣', '冷氣電費', '幾坪'], hrefs: ['/tools/aircon-sizing-calculator', '/tools/electricity-calculator'] },
  { keywords: ['卡債', '欠卡費', '債務', '還不出來'], hrefs: ['/tools/debt-consolidation-calculator'] },
  { keywords: ['房租', '租屋', '租金', '房東'], hrefs: ['/tools/rent-subsidy-calculator', '/tools/rent-deduction-calculator'] },
  { keywords: ['年終', '年終獎金', '紅包'], hrefs: ['/tools/year-end-bonus-calculator'] },
  { keywords: ['報稅', '所得稅', '要繳多少稅'], hrefs: ['/tools/income-tax-calculator', '/tools/freelance-tax-calculator'] },
  { keywords: ['退休', '幾歲能退', '勞保', '勞退', '資產幾歲用完'], hrefs: ['/tools/retirement-planning', '/tools/retirement-combined-calculator'] },
  { keywords: ['分帳', 'AA', '分錢', '聚餐'], hrefs: ['/tools/split-calculator'] },
  { keywords: ['外送', '跑單', '熊貓', 'Uber'], hrefs: ['/tools/delivery-income-calculator'] },
  { keywords: ['買房', '房貸', '青安', '轉貸'], hrefs: ['/tools/mortgage-calculator'] },
  { keywords: ['買車', '車貸', '養車'], hrefs: ['/tools/car-cost-calculator'] },
  { keywords: ['股票', '抽籤', 'ETF', '配息'], hrefs: ['/tools/stock-calculator', '/tools/etf-dividend-calculator'] },
  { keywords: ['育嬰', '育兒', '留停', '津貼'], hrefs: ['/tools/parental-benefit-calculator', '/tools/parental-leave-benefit-calculator'] },
  { keywords: ['失業', '離職', '資遣', '加班'], hrefs: ['/tools/unemployment-benefit-calculator', '/tools/severance-calculator', '/tools/overtime-calculator'] },
  { keywords: ['遺產', '贈與', '房屋稅', '房地合一'], hrefs: ['/tools/estate-gift-tax-calculator', '/tools/house-tax-calculator', '/tools/real-estate-gains-tax-calculator'] },
  { keywords: ['電費', '這期電費', '一度多少'], hrefs: ['/tools/electricity-calculator'] },
  { keywords: ['國保', '國民年金', '沒工作保險'], hrefs: ['/tools/national-pension-calculator'] },
  { keywords: ['學貸', '就學貸款', '學生貸款'], hrefs: ['/tools/student-loan-calculator'] },
  { keywords: ['水費', '水費帳單', '自來水'], hrefs: ['/tools/water-bill-calculator'] },
];

import { toolLastUpdated } from './toolLastUpdated';

export interface SourceLink {
  label: string;
  href: string;
}

export interface GovernanceMeta {
  version: string;
  dataYear: string;
  updatedAt: string;
  sources: SourceLink[];
}

export const platformGovernance: GovernanceMeta = {
  version: 'TW-2027.01',
  dataYear: '2027 年度',
  updatedAt: '2027-01-01',
  sources: [
    { label: '勞動部（歷年最低工資調整）', href: 'https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016' },
    { label: '勞保局（116 年勞保投保薪資）', href: 'https://www.bli.gov.tw/0108700.html' },
    { label: '健保署（116 年投保金額分級表，116 年 1 月 1 日生效）', href: 'https://www.nhi.gov.tw/ch/cp-19421-f9533-2569-1.html' },
    { label: '財政部（115 年綜所稅免稅額與扣除額）', href: 'https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=34b463dc8f1b49f29d440d92a6fd5139' },
    { label: '中央銀行（五大銀行新承做房貸利率）', href: 'https://www.cbc.gov.tw/tw/cp-302-192614-192cb-1.html' },
  ],
};

export const coreToolGovernance: Record<'salary' | 'incomeTax' | 'mortgage' | 'insurance' | 'electricity' | 'water' | 'studentLoan' | 'childcareBenefit', GovernanceMeta> = {
  salary: {
    version: 'SALARY-2027.01',
    dataYear: '2027 年度',
    updatedAt: toolLastUpdated['/tools/salary-calculator'],
    sources: [
      { label: '勞動部（歷年最低工資調整）', href: 'https://www.mol.gov.tw/1607/28162/28166/28180/99861/28184/29016' },
      { label: '勞保局（116 年勞保費率與投保薪資）', href: 'https://www.bli.gov.tw/0108700.html' },
      { label: '健保署（116 年投保金額分級表，116 年 1 月 1 日生效）', href: 'https://www.nhi.gov.tw/ch/cp-19421-f9533-2569-1.html' },
    ],
  },
  incomeTax: {
    version: 'TAX-115.08',
    dataYear: '115 年度所得（2027 年 5 月申報）',
    updatedAt: toolLastUpdated['/tools/income-tax-calculator'],
    sources: [
      { label: '財政部（115 年度每人基本生活所需費用 22 萬元）', href: 'https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=eaa048b49f3e42b6a31f9851fc907866' },
      { label: '財政部（115 年綜所稅免稅額與扣除額）', href: 'https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=34b463dc8f1b49f29d440d92a6fd5139' },
      { label: '財政部（房屋租金支出特別扣除額）', href: 'https://www.etax.nat.gov.tw/etwmain/tax-info/understanding/tax-saving-secret/ZJ1Zn0P' },
      { label: '臺北國稅局（115 年累進稅率級距）', href: 'https://www.ntbt.gov.tw/multiplehtml/1b82b380e1a34de9afd204d39b007db2' },
    ],
  },
  mortgage: {
    version: 'MORTGAGE-2026.07',
    dataYear: '2026 年度',
    updatedAt: toolLastUpdated['/tools/mortgage-calculator'],
    sources: [
      { label: '財政部（青安3.0）', href: 'https://www.mof.gov.tw/singlehtml/384fb3077bb349ea973e7fc6f13b6974?cntId=2bc35b71dbd04bfaba2d2c88640042c4' },
      { label: '中央銀行（五大銀行新承做放款利率）', href: 'https://www.cbc.gov.tw/tw/cp-302-192614-192cb-1.html' },
      { label: '金管會（個人購屋貸款定型化契約範本）', href: 'https://law.banking.gov.tw/Chi/GetLawFile.ashx?fileid=0000152964' },
      { label: '中央銀行（2026-09-17 理監事會：第二戶 7 成仍無寬限期）', href: 'https://www.cbc.gov.tw/tw/dl-227607-940a1ee134084bcba0297e62e779e6bf.html' },
      { label: 'Money101（青安3.0階梯利率整理）', href: 'https://www.money101.com.tw/blog/%E5%8F%B0%E7%81%A3%E5%90%84%E5%AE%B6%E9%8A%80%E8%A1%8C%E5%AE%89%E5%BF%83%E6%88%90%E5%AE%B6%E9%9D%92%E5%B9%B4%E8%B3%BC%E5%B1%8B%E8%B2%B8%E6%AC%BE%E5%84%AA%E6%83%A0%E6%AF%94%E8%BC%83' },
    ],
  },
  insurance: {
    version: 'INSURANCE-2027.01',
    dataYear: '2027 年度',
    updatedAt: toolLastUpdated['/tools/insurance-calculator'],
    sources: [
      { label: '勞保局（116 年勞保費率與投保薪資）', href: 'https://www.bli.gov.tw/0108700.html' },
      { label: '健保署（116 年投保金額分級表，116 年 1 月 1 日生效）', href: 'https://www.nhi.gov.tw/ch/cp-19421-f9533-2569-1.html' },
      { label: '健保署（一般保險費計算）', href: 'https://www.nhi.gov.tw/ch/cp-3277-6c895-2588-1.html' },
    ],
  },
  electricity: {
    version: 'ELECTRICITY-2027.01',
    dataYear: '2027 年度（3 月底前電價不調整）',
    updatedAt: toolLastUpdated['/tools/electricity-calculator'],
    sources: [
      { label: '經濟部（2026-12-16 電價審議會決議：115 年下半年電價不調整）', href: 'https://www.moea.gov.tw/MNS/populace/news/News.aspx?kind=1&menu_id=40&news_id=124874' },
      { label: '台電（住宅用電電價表）', href: 'https://www.taipower.com.tw/2289/2290/46940/simpleList' },
      { label: '台電（租屋電費查詢）', href: 'https://service.taipower.com.tw/ebpps2/simplebill/tenant/simple-query-bill' },
      { label: '經濟部能源署（住宅家電汰舊換新節能補助）', href: 'https://save3000.moeaea.gov.tw' },
    ],
  },
  water: {
    version: 'WATER-2026.12',
    dataYear: '2026 年度',
    updatedAt: toolLastUpdated['/tools/water-bill-calculator'],
    sources: [
      { label: '台水（抄表計費：費率與代徵費公式）', href: 'https://www.water.gov.tw/ch/Subject/Detail/1288?nodeId=813' },
      { label: '台水（歷次水價調整：基本費與四段單價）', href: 'https://www.water.gov.tw/ch/Subject/Detail/3768?nodeId=4889' },
      { label: '北水（常見問答：五級單價、基本費、回饋費、污水費）', href: 'https://www.water.gov.taipei/News_Content.aspx?n=30E4EDA27F6D9953&sms=87415A8B9CE81B16&s=451916B5DE7ECE31' },
      { label: '中央社（水價研議：32 年未調、等最佳時機）', href: 'https://www.cna.com.tw/news/afe/202612090232.aspx' },
    ],
  },
  studentLoan: {
    version: 'STUDENT-LOAN-2026.12',
    dataYear: '2026 年度',
    updatedAt: toolLastUpdated['/tools/student-loan-calculator'],
    sources: [
      { label: '教育部（就學貸款辦法 §11：還款期限、寬限期、緩繳、延長）', href: 'https://law.moj.gov.tw/LawClass/LawSingle.aspx?media=print&pcode=H0020008&flno=11' },
      { label: '教育部（就學貸款作業要點：寬限期 2 年、緩繳門檻 5 萬元）', href: 'https://edu.law.moe.gov.tw/LawContent.aspx?id=FL008654' },
      { label: '國發會（人口對策新戰略措施 8：利率補貼 1%、寬限期 2 年）', href: 'https://newpopstrategy.ndc.gov.tw/Content_List.aspx?n=270294B764A64AB5' },
      { label: '臺灣銀行（就學貸款寬緩措施：只繳息、緩繳、延長）', href: 'https://sloan.bot.com.tw' },
    ],
  },
  childcareBenefit: {
    version: 'CHILDCARE-BENEFIT-2027.01',
    dataYear: '現行制＋2027 成長津貼（1/4 起申請、待預算審議撥款）',
    updatedAt: toolLastUpdated['/tools/childcare-benefit-calculator'],
    sources: [
      { label: '行政院（人口對策新戰略—家庭支持篇：成長津貼、生育補足 10 萬、托育與就學費用）', href: 'https://www.ey.gov.tw/Page/5A8A0CB5B41DA11E/be12aa24-b1b9-40dc-8432-1f549a23bf02' },
      { label: '國發會（人口對策新戰略：育兒津貼與成長津貼可疊加）', href: 'https://www.ndc.gov.tw/nc_14813_40165' },
      { label: '國發會（未滿 2 歲托育補助：公共化 7,000–11,000、準公共 13,000–17,000、不得同時領育兒津貼）', href: 'https://newpopstrategy.ndc.gov.tw/Content_List.aspx?n=798D6122E3AD4D27' },
      { label: '衛福部（113 年托育補助再調高：幼兒園月繳公立 1,000、非營利 2,000、準公共 3,000）', href: 'https://www.mohw.gov.tw/cp-18-76253-1.html' },
      { label: '行政院（0 至 2 歲育兒津貼 5,000–7,000 元）', href: 'https://www.gov.tw/News_Content_2_375315' },
    ],
  },
};

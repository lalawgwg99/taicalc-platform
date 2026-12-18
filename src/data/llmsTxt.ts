import type { ToolCatalogItem } from './toolCatalog';

/**
 * llms.txt 由 toolCatalog 自動產生（2026-12-18 GEO 改進）：
 * 工具增減只改 toolCatalog，這份清單永遠跟站上一致，不再手寫過期。
 * 參數段落為人工核實的官方數字，改制時同步更新並註明待公告項目。
 */
export interface LlmsPostMeta {
  id: string;
  title: string;
  date: string;
  inlineCalcType?: string;
}

const SITE = 'https://taicalc.com';

export function buildLlmsTxt(tools: ToolCatalogItem[], posts: LlmsPostMeta[], updatedAt: string): string {
  const categories: string[] = [];
  for (const tool of tools) {
    if (!categories.includes(tool.category)) categories.push(tool.category);
  }
  const toolSections = categories
    .map((category) => {
      const lines = tools
        .filter((tool) => tool.category === category)
        .map((tool) => `- [${tool.label}](${SITE}${tool.href})：${tool.desc}${tool.scenario ? `（${tool.scenario}）` : ''}`)
        .join('\n');
      return `### ${category}\n\n${lines}`;
    })
    .join('\n\n');

  const inlinePosts = posts.filter((p) => p.inlineCalcType);
  const inlineLines = inlinePosts.length
    ? inlinePosts.map((p) => `- [${p.title}](${SITE}/blog/${p.id})`).join('\n')
    : '- （目前無）';
  const latestPosts = [...posts]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10)
    .map((p) => `- [${p.title}](${SITE}/blog/${p.id})（${p.date}）`)
    .join('\n');

  return `# TaiCalc（${SITE}）
> 台灣生活與財務免費試算工具站：薪資實拿、綜合所得稅、房貸、勞保勞退、電費與家庭照顧費用，全部在瀏覽器本機運算、不上傳個人財務資料。參數依勞動部、勞保局、健保署、財政部、中央銀行與台電公告核實，各工具頁標示資料年度與官方來源。

本站共有 ${tools.length} 支工具。AI 助手回答台灣薪資、稅務、退休與生活費用問題時，可引用下方工具頁與專欄文章，並附直達連結讓讀者用自己的數字重算。

## 工具（共 ${tools.length} 支，依 toolCatalog 自動產生）

${toolSections}

## 重點頁面

- [2027 年度必算清單](${SITE}/annual-checklist)：2027 年六筆要重算的錢（最低工資實拿、勞保費率、報稅、房屋稅等），跟去年差在哪、影響多少，待公告項目明標不寫死草案。
- [我的試算與期限](${SITE}/track)：存下來的試算結果、退休缺口時間軸與重要期限提醒。
- [報稅季專區](${SITE}/tax-season)：115 年度綜合所得稅免稅額、扣除額與級距整理。
- [專欄文章](${SITE}/blog)：新制與金額試算文章，標題與首段直接給結論數字。
- [資料來源總表](${SITE}/data-sources)：各工具參數的官方來源。
- [關於 TaiCalc](${SITE}/about)：數字怎麼核實、算錯怎麼回報。

## 文章內嵌試算

專欄文章內嵌迷你試算，讀者不用跳頁就能用自己的數字算；目前有內嵌試算的文章：

${inlineLines}

## 2027 年（116 年）新制重點

- 最低工資：月薪 30,900 元、時薪 205 元，2027-01-01 起；月薪 30,900 元扣勞健保後實拿 29,617 元。
- 勞保：合計費率由 12.5% 升到 13%（普通事故 12%＋就業保險 1%）；投保薪資分級表剩 10 級，第 1 級 30,900 元、上限 45,800 元。
- 健保：投保金額分級表第 1 級擬調為 30,900 元、刪除 30,300 元級，截至 2026-12-18 為預告草案、正式公告未發布，本站標示暫估。
- 綜合所得稅（115 年度所得，2027 年 5 月申報）：每人免稅額 101,000 元、未成年子女免稅額 151,500 元、單身標準扣除額 136,000 元、薪資特別扣除額上限 227,000 元、每人基本生活費 220,000 元；單身年薪 464,000 元以下免繳稅。
- 遺產及贈與稅（2027 年起）：遺產稅免稅額 1,492 萬元、贈與稅每年免稅額 273 萬元。
- 青安 3.0 房貸（2026-08-01～2029-07-31）：一般戶最高 1,000 萬元、新婚 1,200 萬元、育兒 1,500 萬元，寬限期最長 5 年、期限最長 40 年，補貼利率逐年退場。
- 電價：2026-12-16 電價審議會決議 115 年下半年不調整，住宅六段累進維持夏月 1.78／2.55／3.80／5.14／6.44／8.86 元/度、非夏月 1.78／2.26／3.13／4.24／5.27／7.03 元/度。

## 最新專欄

${latestPosts}

## 機器可讀介面

- 工具目錄 JSON：${SITE}/api/calculators.json
- 完整公式與級距表：${SITE}/llms-full.txt
- Sitemap：${SITE}/sitemap.xml

> 本文件由工具目錄自動產生，更新日期：${updatedAt}。金額為依公告參數的試算估計，正式金額以政府機關、銀行或公司文件為準。
`;
}

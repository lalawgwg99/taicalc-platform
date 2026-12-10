# TaiCalc 設計審查修復交付報告（分支：`design/audit-fixes`）

- **基準分支**：`main` @ `6d16723`
- **目的**：落實整站設計審查 Top 10 高影響修復，遵守紅線（不直推 `main`、不改任何頁面 `<title>`、不改分潤連結值、不改官方參數）。

---

## 一、改了什麼、為什麼、影響範圍

### 1. 390px 單層邊距解放 ＋ 71 個大字號 input 修復 ＋ 錨點防遮擋 ＋ 44px 觸控
- **檔案**：`src/layouts/ToolLayout.astro`、`src/styles/global.css`
- **改動**：
  - `ToolLayout.astro` 傳入 `fullWidth` 給 `<Layout>`，消除雙層 `px-4` 疊加，390px 工具內容寬度由 `320.6px`（82.2%）恢復至 `358px`（91.8%，達標 ≥84% / 328px）。
  - `ToolLayout.astro` 頂部返回連結「所有工具」補 `min-h-[44px] shrink-0 whitespace-nowrap`，防止 390px 下折行成「所有工 / 具」。
  - `global.css` 手機斷點 `<640px` 歸零 `.book-tool` 內殘留 `.card-surface` / `.calculator-card` / `.calculator-subcard` 的左右 padding（解決 FIRE、薪資等元件被壓成 `281px`/`246px` 的問題）。
  - `global.css` 移除 `.book-tool .calculator-shell input` 的 `font-size: 1rem !important`，並在 `<=768px` 防 iOS 縮放規則中排除 `receipt-main-value` 與 `text-lg`～`text-5xl`，解放 `SplitCalculator.vue` 總額輸入等全站 32 支計算機、71 個大字號 input。
  - `global.css` 補全域 `[id] { scroll-margin-top: 5.5rem; }`（閃避 72px sticky nav）；補 `.stat-value-lg`/`.receipt-main-value`/`.money-value` 的 `white-space: nowrap; font-variant-numeric: tabular-nums;`。
  - `global.css` 觸控目標修正：`.site-menu-button` 36→44px、`.site-footer-links a` 升至 14px ＋ `min-height: 44px`、`.site-footer-bottom` 與法律連結升至 12px ＋ `min-height: 44px`。
- **影響範圍**：全站 37 支工具頁、導覽列、頁尾與所有錨點跳轉。

### 2. 首頁長頁 sticky 分類導覽 chips ＋ 搜尋一鍵清除 ＋ 44px 常用連結
- **檔案**：`src/pages/index.astro`
- **改動**：
  - 7 大工具分類上方新增 sticky 橫向分類導覽列 `.book-cat-nav`（墨綠底線選中態、單行橫滑、`min-height: 44px`），搭配 `scroll-margin-top: 8.5rem` 與 `IntersectionObserver` 自動高亮當前段落並水平對齊。
  - 搜尋欄新增手機一鍵清除鈕 `#search-clear-btn`（44×44px，有輸入時顯示）。
  - `.book-quick a` 補 `min-height: 44px`，兼顧無框視覺與手機觸控。
- **影響範圍**：首頁 `/` 桌機與 390px 手機版。

### 3. Phase A 合併三頁排版修復 ＋ 殘留 301 內鏈修正
- **檔案**：`src/pages/tools/mortgage-calculator.astro`、`src/pages/tools/car-cost-calculator.astro`、`src/pages/tools/stock-calculator.astro`、`src/pages/tools/personal-loan-calculator.astro`、`src/components/calculators/PersonalLoanCalculator.vue`
- **改動**：
  - 三個合併分頁的第二分頁說明區塊 `<div class="mt-8">` 補上 `prose prose-gray max-w-none text-sm`，修復 Tailwind Preflight 壓平標題、段落與清單的純文字牆問題。
  - 修正信貸頁指向已刪除 `/tools/refinance-calculator` 與 `/tools/car-loan-calculator` 的 3 處舊內鏈，改直指 `/tools/mortgage-calculator?tab=refinance` 與 `/tools/car-cost-calculator?tab=loan`。
- **影響範圍**：房貸、買車、股票、信貸四支主力頁。

### 4. 新工具視覺統一 ＋ 6 處真·視覺實框去框 ＋ 掛載預設結果補齊
- **檔案**：`src/pages/tools/water-bill-calculator.astro`、`src/pages/tools/student-loan-calculator.astro`、`src/pages/tools/childcare-benefit-calculator.astro`、`src/components/calculators/DividendTaxCalculator.vue`、`src/components/calculators/LoanPitfallDetector.vue`、`src/components/calculators/RentVsBuy.vue`、`src/components/calculators/ApplianceEnergyCompare.vue`、`src/components/calculators/SplitCalculator.vue`
- **改動**：
  - 水費／學貸／育兒補助三頁 sticky 導覽底色由 `bg-paper-100` 統一為 `bg-[#FDFCF8]` 消除與頁身色差，並修正 `water-bill-calculator.astro` 的 `category` 為 `居住與房產` 對齊 `toolCatalog.ts`。
  - `DividendTaxCalculator.vue` 移除 `<template>` 前無效 `//` 註解、刪除與 `ToolLayout` 下一步重複的手寫連結、報稅 54C/76/71 關鍵說明升至 14px。
  - 清除 6 處未被 `.book-tool` 去框的真·視覺實框：`LoanPitfallDetector.vue`（4 處改細線＋補預設範例不再掛載空白＋`<summary>` 44px）、`RentVsBuy.vue`（1 處去框＋44px 按鈕）、`ApplianceEnergyCompare.vue`（1 處去框＋清無效註解＋電價說明升 14px）。
  - `SplitCalculator.vue` 轉帳結果金額由 24px 升格為 `.receipt-main-value`（≥40px、不斷行、`tabular-nums`）。

### 5. iPhone Safari 剪貼簿與匯出備援統一 ＋ 部落格 `<ol>` 修復與文案修正
- **檔案**：`src/utils/clipboard.ts`、`src/nestegg/App.tsx`、8 支比較元件（`CostOfLivingCompare`、`ElectricityCompare`、`EtfCompare`、`LaborPensionLumpVsMonthly`、`MortgageCompare`、`MortgageTermCompare`、`PensionContributionCompare`、`RentVsBuy`）、`src/pages/blog/[slug].astro`、`src/pages/404.astro`、`src/content/blog/2027-labor-insurance-grade-table-10-levels-guide.md`、`src/content/blog/2026-0050-dividend-calculator-guide.md`
- **改動**：
  - `clipboard.ts` 補 `ta.focus?.()` 與 `ta.setSelectionRange?.(0, text.length)`，確保 iOS Safari `readonly` textarea 選取複製成功。
  - 8 支比較元件全面改用 `copyTextWithFallback`，並移除 4 支比較元件連結文字中的重複箭頭 `→ →`。
  - `/nestegg` 匯出 JSON 改用 `shareOrOpenFile`，避免 iOS Safari `a.download` 立即 revoke 失效。
  - `blog/[slug].astro` 拆開 `ul` / `ol`，修正 `<ol>` 為 `decimal` 數字序號，blockquote 與連結對齊 `#1D4B34` 墨綠紙感。
  - 修正 `404.astro` 殘留「27 支」為動態 `toolCatalog.length`（38 支）、修正勞保級距文漏字「整年總共→整年總額」、0050 文補導流 `/tools/dividend-tax-calculator`。

---

## 二、驗證結果

- **`npm run test`（Vitest）**：**57 test files / 592 tests 全數通過**（Exit Code 0）。
- **`npm run build`（Astro SSG）**：**267 pages 建置完成**（Exit Code 0）。
- **紅線核對**：未改動任何頁面 `<title>`、未改動分潤連結值、未改動官方參數數值、未推送 `main`。

## 三、Build 過程額外發現（供 Muse 追蹤）
- `astro build` 預渲染 `/tools/overtime-calculator.html` 時印出既有錯誤：`ReferenceError: clampHours is not defined`（來自 `OvertimeCalculator.vue` 既有程式碼，不在本次設計分支修改範圍內，建議另單修復）。

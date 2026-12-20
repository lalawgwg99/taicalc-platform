/**
 * 專欄熱門排序（手動維護，依 GA 文章瀏覽）。
 * 依據：2026-12-13～12-19 GA 近 7 天熱門（2027 健保 736、育兒 325、年終 166）
 * ＋ 2026-12-14 選題公式熱門前 10（育兒津貼、健保分級表、普發現金、0050 配息、
 * 外送收入、老人健保免費、育嬰新制）。每月更新一次即可。
 */
export const BLOG_HOT_SLUGS: string[] = [
  '2027-nhi-insured-amount-grading-table-draft-guide',
  '2027-child-growth-allowance-5000-guide',
  '2026-year-end-bonus-tax-withholding-guide',
  '2026-cash-handout-10000-vs-20000-guide',
  '2026-0050-dividend-calculator-guide',
  '2026-delivery-monthly-income-after-new-act',
  '2026-elderly-nhi-premium-free-guide',
  '2026-childcare-package-third-reading-parental-leave-2027-guide',
  '2027-estate-gift-tax-exemption-increase-guide',
  '2026-rent-subsidy-300-billion-application-guide',
  '2026-central-bank-rate-hike-mortgage-monthly-payment-guide',
  '2026-nhi-supplementary-premium-guide',
];

export const blogHotRank = (slug: string): number => {
  const i = BLOG_HOT_SLUGS.indexOf(slug);
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
};

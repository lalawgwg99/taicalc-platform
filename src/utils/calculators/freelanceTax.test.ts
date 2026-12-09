import { describe, expect, it } from 'vitest';
import {
  buildSampleTransactions,
  calculateFreelanceTax,
  categorizeTransaction,
  decodeCsvBytes,
  estimateWithholding,
  normalizeDate,
  parseCsvText,
  rowsBucket,
  rowsToTransactions,
  summarizeTransactions,
  SAMPLE_WITHHOLDING,
} from './freelanceTax';

// 費用率對財政部「一百十四年度執行業務者費用標準」
// （115.3.27 台財稅字第 11404667891 號令）核實：程式設計師 20%、著作人 30%。
// 綜所稅參數（115 年度）：免稅額 101,000、標準扣除額單身 136,000、
// 基本生活費 220,000（比較基礎 237,000 > 220,000，差額 0）；級距 5% 至 610,000、
// 12% 至 1,380,000（速算扣除 42,700）。

describe('費用率推計 vs 設帳核實', () => {
  it('程式設計師：費用 35 萬高於費用率推計 20 萬，核實省 7,500 元', () => {
    const result = calculateFreelanceTax({
      grossIncome: 1000000,
      actualExpenses: 350000,
      expenseRate: 0.2,
    });
    expect(result.rateMethodExpenses).toBe(200000);
    expect(result.rateMethod.netIncome).toBe(800000);
    expect(result.rateMethod.taxableIncome).toBe(563000);
    expect(result.rateMethod.tax).toBe(28150);
    expect(result.actualMethod.netIncome).toBe(650000);
    expect(result.actualMethod.taxableIncome).toBe(413000);
    expect(result.actualMethod.tax).toBe(20650);
    expect(result.betterMethod).toBe('actual');
    expect(result.taxDifference).toBe(7500);
    expect(result.breakEvenExpenses).toBe(200000);
  });

  it('費用只有 10 萬時費用率法較省', () => {
    const result = calculateFreelanceTax({
      grossIncome: 1000000,
      actualExpenses: 100000,
      expenseRate: 0.2,
    });
    expect(result.actualMethod.tax).toBe(36860);
    expect(result.betterMethod).toBe('rate');
    expect(result.taxDifference).toBe(-8710);
    expect(result.payableTax).toBe(28150);
  });

  it('費用剛好等於費用率推計時兩法相同', () => {
    const result = calculateFreelanceTax({
      grossIncome: 1000000,
      actualExpenses: 200000,
      expenseRate: 0.2,
    });
    expect(result.betterMethod).toBe('equal');
    expect(result.taxDifference).toBe(0);
  });

  it('收入為 0 時稅額 0、不產生 NaN', () => {
    const result = calculateFreelanceTax({ grossIncome: 0, actualExpenses: 0, expenseRate: 0.2 });
    expect(result.payableTax).toBe(0);
    expect(result.actualExpenseRatio).toBe(0);
    expect(result.settlementKind).toBe('zero');
  });

  it('負數輸入箝制為 0', () => {
    const result = calculateFreelanceTax({ grossIncome: -5000, actualExpenses: -100, expenseRate: 0.2 });
    expect(result.rateMethod.netIncome).toBe(0);
    expect(result.payableTax).toBe(0);
  });
});

describe('9B 稿費免稅額', () => {
  it('稿費 80 萬：先減 18 萬免稅，費用率法所得 434,000', () => {
    const result = calculateFreelanceTax({
      grossIncome: 800000,
      actualExpenses: 250000,
      expenseRate: 0.3,
      isManuscript: true,
    });
    expect(result.manuscriptExemptionApplied).toBe(180000);
    expect(result.rateMethodExpenses).toBe(186000);
    expect(result.rateMethod.netIncome).toBe(434000);
    expect(result.rateMethod.tax).toBe(9850);
    expect(result.actualMethod.netIncome).toBe(370000);
    expect(result.actualMethod.tax).toBe(6650);
    expect(result.taxDifference).toBe(3200);
  });

  it('稿費未達 18 萬全額免稅', () => {
    const result = calculateFreelanceTax({
      grossIncome: 150000,
      actualExpenses: 0,
      expenseRate: 0.3,
      isManuscript: true,
    });
    expect(result.rateMethod.netIncome).toBe(0);
    expect(result.payableTax).toBe(0);
  });
});

describe('補退稅預估', () => {
  it('已扣繳 3 萬、應納 20,650 → 退稅 9,350', () => {
    const result = calculateFreelanceTax({
      grossIncome: 1000000,
      actualExpenses: 350000,
      expenseRate: 0.2,
      withholdingTax: 30000,
    });
    expect(result.payableTax).toBe(20650);
    expect(result.netSettlement).toBe(-9350);
    expect(result.settlementKind).toBe('refund');
  });

  it('未扣繳 → 全額補稅', () => {
    const result = calculateFreelanceTax({
      grossIncome: 1000000,
      actualExpenses: 350000,
      expenseRate: 0.2,
      withholdingTax: 0,
    });
    expect(result.netSettlement).toBe(20650);
    expect(result.settlementKind).toBe('pay');
  });
});

describe('單次給付扣繳估計', () => {
  it('10 萬元：扣繳 10,000、補充保費 2,110', () => {
    expect(estimateWithholding(100000)).toEqual({ withholdingTax: 10000, supplementaryPremium: 2110 });
  });

  it('剛好 2 萬元：稅額 2,000 未逾門檻免扣繳，補充保費 422', () => {
    expect(estimateWithholding(20000)).toEqual({ withholdingTax: 0, supplementaryPremium: 422 });
  });

  it('19,999 元：兩者皆不扣', () => {
    expect(estimateWithholding(19999)).toEqual({ withholdingTax: 0, supplementaryPremium: 0 });
  });

  it('20,009 元：稅額 2,000.9 角以下捨去為 2,000 仍免扣，補充保費照扣', () => {
    // 扣繳稅額計至元、角以下捨去；20,010 元起才扣 2,001 元
    // （2026-12-08 Gemini 審查指出、已對扣繳率標準第 13 條核實）。
    expect(estimateWithholding(20009)).toEqual({ withholdingTax: 0, supplementaryPremium: 422 });
    expect(estimateWithholding(20010)).toEqual({ withholdingTax: 2001, supplementaryPremium: 422 });
  });
});

describe('CSV 解析', () => {
  it('支出/存入分欄＋民國日期', () => {
    const parsed = parseCsvText('日期,摘要,支出,存入\n115/03/05,匯款收入,0,80000\n115/03/06,Adobe 訂閱,1680,0');
    expect(parsed.mapping).toMatchObject({ date: 0, description: 1, debit: 2, credit: 3 });
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs).toHaveLength(2);
    expect(txs[0]).toMatchObject({ date: '2026-03-05', amount: 80000, category: 'income' });
    expect(txs[1]).toMatchObject({ date: '2026-03-06', amount: -1680, category: 'software' });
  });

  it('單一金額欄＋引號內逗號', () => {
    const parsed = parseCsvText('交易日,交易內容,金額\n2026/01/02,"匯款, 案款",120000\n2026/01/03,高鐵車票,-1400');
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs[0].description).toBe('匯款, 案款');
    expect(txs[0].amount).toBe(120000);
    expect(txs[1]).toMatchObject({ amount: -1400, category: 'transport' });
  });

  it('金額千分位與括號負數', () => {
    const parsed = parseCsvText('日期,摘要,金額\n2026/02/01,工作室租金,"(15,000)"');
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs[0].amount).toBe(-15000);
    expect(txs[0].category).toBe('rent');
  });

  it('Big5 編碼自動偵測', () => {
    // 「日期,摘要,支出,存入\n115/03/05,匯款收入,0,80000」的 Big5 位元組
    const bytes = new Uint8Array([164, 233, 180, 193, 44, 186, 75, 173, 110, 44, 164, 228, 165, 88, 44, 166, 115, 164, 74, 10, 49, 49, 53, 47, 48, 51, 47, 48, 53, 44, 182, 215, 180, 218, 166, 172, 164, 74, 44, 48, 44, 56, 48, 48, 48, 48]);
    const text = decodeCsvBytes(bytes);
    expect(text).toContain('日期,摘要,支出,存入');
    const parsed = parseCsvText(text);
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs[0]).toMatchObject({ date: '2026-03-05', amount: 80000, category: 'income' });
  });

  it('UTF-8 BOM 去除', () => {
    const bytes = new TextEncoder().encode('﻿日期,摘要,金額\n2026/01/01,測試,100');
    expect(decodeCsvBytes(bytes).startsWith('日期')).toBe(true);
  });

  it('TSV 貼上（Excel／Google 試算表複製）自動偵測 Tab 分隔', () => {
    const parsed = parseCsvText('日期\t摘要\t支出\t存入\n115/03/05\t匯款收入\t0\t80000\n115/03/06\tAdobe 訂閱\t1680\t0');
    expect(parsed.mapping).toMatchObject({ date: 0, description: 1, debit: 2, credit: 3 });
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs).toHaveLength(2);
    expect(txs[0]).toMatchObject({ date: '2026-03-05', amount: 80000, category: 'income' });
    expect(txs[1]).toMatchObject({ amount: -1680, category: 'software' });
  });

  it('TSV 與 CSV 解析結果一致（貼上路徑與檔案路徑等價）', () => {
    const csv = parseCsvText('日期,摘要,金額\n2026/01/02,匯款案款,120000\n2026/01/03,高鐵車票,-1400');
    const tsv = parseCsvText('日期\t摘要\t金額\n2026/01/02\t匯款案款\t120000\n2026/01/03\t高鐵車票\t-1400');
    const strip = (txs: ReturnType<typeof rowsToTransactions>) =>
      txs.map(({ date, description, amount, category }) => ({ date, description, amount, category }));
    expect(strip(rowsToTransactions(tsv.rows, tsv.mapping))).toEqual(
      strip(rowsToTransactions(csv.rows, csv.mapping)),
    );
  });

  it('TSV 引號儲存格含逗號與跨行換行', () => {
    const parsed = parseCsvText('日期\t摘要\t金額\n2026/01/02\t"匯款, 案款\n第二行備註"\t120000\n2026/01/03\t高鐵車票\t-1400');
    const txs = rowsToTransactions(parsed.rows, parsed.mapping);
    expect(txs).toHaveLength(2);
    expect(txs[0].description).toContain('匯款, 案款');
    expect(txs[0].amount).toBe(120000);
    expect(txs[1].amount).toBe(-1400);
  });

  it('rowsBucket 筆數區間', () => {
    expect(rowsBucket(0)).toBe('le10');
    expect(rowsBucket(10)).toBe('le10');
    expect(rowsBucket(11)).toBe('11_50');
    expect(rowsBucket(50)).toBe('11_50');
    expect(rowsBucket(51)).toBe('gt50');
  });

  it('normalizeDate 支援西元與民國', () => {
    expect(normalizeDate('2026-03-05')).toBe('2026-03-05');
    expect(normalizeDate('115/3/5')).toBe('2026-03-05');
    expect(normalizeDate('20260305')).toBe('2026-03-05');
  });
});

describe('自動歸類', () => {
  it('關鍵字命中並回報理由', () => {
    expect(categorizeTransaction('中華電信光世代', -1099)).toEqual({ category: 'telecom', reason: '中華電信' });
    expect(categorizeTransaction('外包切版費', -22000).category).toBe('outsourcing');
    expect(categorizeTransaction('跨行轉帳手續費', -15).category).toBe('fees');
  });

  it('利息與個人消費歸非業務', () => {
    expect(categorizeTransaction('銀行利息', 312).category).toBe('personal');
    expect(categorizeTransaction('全家便利商店', -185).category).toBe('personal');
  });

  it('無命中時收入歸接案收入、支出歸其他費用', () => {
    expect(categorizeTransaction('不明款項', 5000)).toEqual({ category: 'income', reason: null });
    expect(categorizeTransaction('不明支出', -5000)).toEqual({ category: 'other-expense', reason: null });
  });
});

describe('範例資料全流程', () => {
  it('範例彙總：收入 1,139,000、費用 283,843，核實省 6,725 且退稅', () => {
    const txs = buildSampleTransactions();
    const summary = summarizeTransactions(txs);
    expect(summary.incomeTotal).toBe(1139000);
    expect(summary.expenseTotal).toBe(283843);
    const result = calculateFreelanceTax({
      grossIncome: summary.incomeTotal,
      actualExpenses: summary.expenseTotal,
      expenseRate: 0.2,
      withholdingTax: SAMPLE_WITHHOLDING,
    });
    expect(result.rateMethod.tax).toBe(38204);
    expect(result.actualMethod.tax).toBe(31479);
    expect(result.taxDifference).toBe(6725);
    expect(result.betterMethod).toBe('actual');
    expect(result.settlementKind).toBe('refund');
    expect(result.netSettlement).toBe(31479 - SAMPLE_WITHHOLDING);
  });
});

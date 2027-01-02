import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 巡檢第 6 組（債務）金額欄守門（2027-01-02，總監分派第 10 項）：
 * 金額欄不可用 v-model.number（貼上千分位逗號 10,000 會截斷成 10），
 * 必須 v-model＋moneyInput 正規化。利率等小數欄保留 .number 不在此限。
 * 沒修時本測試必失敗（personal-loan／snowball／student-loan 原始碼命中）。
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const MONEY_FIELDS: Record<string, string[]> = {
  'src/components/calculators/PersonalLoanCalculator.vue': [
    'amount', 'originationFee', 'monthlyFee', 'debt.balance', 'debt.payment',
  ],
  'src/components/calculators/DebtSnowballAvalancheCalculator.vue': [
    'debt.balance', 'debt.minPayment', 'extraPayment',
  ],
  'src/components/calculators/StudentLoanCalculator.vue': ['totalAmount'],
  'src/components/calculators/DecisionCalculator.vue': [
    'debt.balance', 'debt.payment', 'debtPlan.fee', 'debtPlan.penalty', 'debtPlan.extra',
  ],
};

describe('第6組金額欄千分位守門', () => {
  for (const [file, fields] of Object.entries(MONEY_FIELDS)) {
    it(`${file} 金額欄不用 v-model.number 且有正規化`, () => {
      const src = read(file);
      for (const field of fields) {
        expect(src, `${field} 仍是 v-model.number`).not.toContain(`v-model.number="${field}"`);
        expect(src, `${field} 缺 v-model`).toContain(`v-model="${field}"`);
      }
      expect(src).toMatch(/normalizeMoney(Ref|Field)/);
    });
  }

  it('開辦費口徑全站一致：市場常見 0～9,000 元，不再寫 0～3,000', () => {
    for (const file of [
      'src/pages/tools/debt-consolidation-calculator.astro',
      'src/pages/tools/personal-loan-calculator.astro',
      'src/components/calculators/PersonalLoanCalculator.vue',
      'src/components/calculators/LoanPitfallDetector.vue',
    ]) {
      const src = read(file);
      expect(src, file).not.toMatch(/0[~～]3,000/);
      expect(src, file).toMatch(/0[~～]9,000/);
    }
  });
});

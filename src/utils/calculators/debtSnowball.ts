// 債務雪球 vs 雪崩還款對照：逐月模擬引擎。
// 每月流程：各筆先計息（餘額×年利率÷12）→ 每筆付最低應繳 →
// 剩餘預算（每月多還＋已還清債務釋出的月付）全砸當下目標筆。
// 雪球＝餘額最小優先；雪崩＝年利率最高優先。順序相同時不重新排序（穩定排序）。

export interface SnowballDebtInput {
  name: string;
  balance: number;
  annualRate: number;
  minPayment: number;
}

export interface SnowballPlan {
  method: 'snowball' | 'avalanche';
  /** 總還款月數（全部還清的月份；超限時為 MAX_MONTHS） */
  months: number;
  /** 總利息（元） */
  totalInterest: number;
  /** 總還款（本金＋利息，元） */
  totalPaid: number;
  /** 各筆還清月份（依原始輸入順序；超限未還清為 null） */
  payoffMonths: Array<number | null>;
  /** 模擬是否超過上限（600 個月） */
  exceededLimit: boolean;
  /** 最低應繳付不出首月利息的債務名（餘額會越滾越大） */
  growingDebts: string[];
}

export const MAX_MONTHS = 600;

const fin = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const money = (value: number): number => Math.round(Number.isFinite(value) ? value : 0);

function simulate(
  method: 'snowball' | 'avalanche',
  debts: SnowballDebtInput[],
  extraPayment: number,
): SnowballPlan {
  const active = debts
    .map((debt, index) => ({
      index,
      name: debt.name,
      balance: Math.max(0, fin(debt.balance)),
      annualRate: Math.min(100, Math.max(0, fin(debt.annualRate))),
      minPayment: Math.max(0, fin(debt.minPayment)),
    }))
    .filter((debt) => debt.balance > 0);

  const initialBalance = active.reduce((sum, debt) => sum + debt.balance, 0);
  const growingDebts = active
    .filter((debt) => debt.annualRate > 0 && debt.minPayment <= (debt.balance * debt.annualRate) / 100 / 12)
    .map((debt) => debt.name);

  if (active.length === 0) {
    return {
      method,
      months: 0,
      totalInterest: 0,
      totalPaid: 0,
      payoffMonths: debts.map(() => null),
      exceededLimit: false,
      growingDebts: [],
    };
  }

  // 優先順序：雪球看餘額（小→大）、雪崩看年利率（高→低）；同值時維持原始順序。
  const order = [...active].sort((a, b) => {
    if (method === 'snowball') return a.balance - b.balance || a.index - b.index;
    return b.annualRate - a.annualRate || a.index - b.index;
  });

  const balances = new Map<number, number>(active.map((debt) => [debt.index, debt.balance]));
  const payoffMonths = new Map<number, number>();
  const monthlyBudget = active.reduce((sum, debt) => sum + debt.minPayment, 0) + Math.max(0, fin(extraPayment));
  let totalPaid = 0;
  let months = 0;
  let exceededLimit = false;

  while (balances.size > 0) {
    months += 1;
    if (months > MAX_MONTHS) {
      exceededLimit = true;
      break;
    }

    // 1) 各筆計息
    for (const [index, balance] of balances) {
      const debt = active.find((item) => item.index === index);
      if (!debt) continue;
      balances.set(index, balance + (balance * debt.annualRate) / 100 / 12);
    }

    // 2) 每筆付最低應繳（不超過當下餘額）
    let spent = 0;
    for (const debt of active) {
      const balance = balances.get(debt.index);
      if (balance === undefined) continue;
      const pay = Math.min(debt.minPayment, balance);
      balances.set(debt.index, balance - pay);
      spent += pay;
      if (balances.get(debt.index)! <= 0.005) {
        balances.delete(debt.index);
        payoffMonths.set(debt.index, months);
      }
    }

    // 3) 剩餘預算全砸當下目標筆（優先順序中第一筆未還清者）
    let leftover = monthlyBudget - spent;
    for (const debt of order) {
      if (leftover <= 0) break;
      const balance = balances.get(debt.index);
      if (balance === undefined) continue;
      const pay = Math.min(leftover, balance);
      balances.set(debt.index, balance - pay);
      leftover -= pay;
      spent += pay;
      if (balances.get(debt.index)! <= 0.005) {
        balances.delete(debt.index);
        payoffMonths.set(debt.index, months);
      }
    }

    totalPaid += spent;
  }

  const paidOff = payoffMonths.size === active.length;
  return {
    method,
    months: exceededLimit ? MAX_MONTHS : months,
    totalInterest: money(Math.max(0, totalPaid - initialBalance)),
    totalPaid: money(totalPaid),
    payoffMonths: debts.map((debt, index) => {
      if (debt.balance <= 0) return null;
      return payoffMonths.get(index) ?? null;
    }),
    exceededLimit: exceededLimit || !paidOff,
    growingDebts,
  };
}

export interface SnowballComparison {
  snowball: SnowballPlan;
  avalanche: SnowballPlan;
  /** 雪崩比雪球省的利息（元；相同為 0） */
  interestSaved: number;
  /** 雪球第一筆還清比雪崩早幾個月（負數代表雪崩反而先還清一筆，順序相同時為 0） */
  firstPayoffGapMonths: number;
  /** 兩法結果完全相同（總月數、總利息、各筆還清月皆一致） */
  identical: boolean;
  /** 兩法的還款順序（債務名，依優先順序排列；只含餘額＞0 的筆數） */
  snowballOrder: string[];
  avalancheOrder: string[];
}

function priorityOrder(
  method: 'snowball' | 'avalanche',
  debts: SnowballDebtInput[],
): string[] {
  const active = debts
    .map((debt, index) => ({ index, name: debt.name, balance: Math.max(0, fin(debt.balance)), annualRate: Math.min(100, Math.max(0, fin(debt.annualRate))) }))
    .filter((debt) => debt.balance > 0);
  const order = [...active].sort((a, b) => {
    if (method === 'snowball') return a.balance - b.balance || a.index - b.index;
    return b.annualRate - a.annualRate || a.index - b.index;
  });
  return order.map((debt) => debt.name);
}

export function compareSnowballAvalanche(
  debts: SnowballDebtInput[],
  extraPayment: number,
): SnowballComparison {
  const snowball = simulate('snowball', debts, extraPayment);
  const avalanche = simulate('avalanche', debts, extraPayment);
  const interestSaved = Math.max(0, snowball.totalInterest - avalanche.totalInterest);
  const firstSnowball = Math.min(...snowball.payoffMonths.filter((m): m is number => m !== null));
  const firstAvalanche = Math.min(...avalanche.payoffMonths.filter((m): m is number => m !== null));
  const firstPayoffGapMonths =
    Number.isFinite(firstSnowball) && Number.isFinite(firstAvalanche)
      ? firstAvalanche - firstSnowball
      : 0;
  const identical =
    snowball.months === avalanche.months &&
    snowball.totalInterest === avalanche.totalInterest &&
    snowball.payoffMonths.every((month, index) => month === avalanche.payoffMonths[index]);
  return {
    snowball,
    avalanche,
    interestSaved,
    firstPayoffGapMonths,
    identical,
    snowballOrder: priorityOrder('snowball', debts),
    avalancheOrder: priorityOrder('avalanche', debts),
  };
}

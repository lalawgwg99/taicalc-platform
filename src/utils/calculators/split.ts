// 分帳結算：應付以最大餘數法取整（合計永遠等於應付總額，轉帳不漂移 $1），
// 再以貪婪配對結清成員間轉帳。
// 已付合計 ≠ 應付總額時，差額一律與店家結算：
//   已付不足 → 仍欠款的成員直接付給店家（unpaid）
//   已付超過 → 店家找錢給結算後仍多付的成員（overpaid）
// 未處理多付時，多付者的應收金額會被默默吞掉、轉帳結果誤導使用者（2026-12-06 實測抓到）。

export interface SplitMember {
  name: string;
  paid: number;
  weight: number;
}

export interface SplitTransaction {
  from: string;
  to: string;
  amount: number;
}

export interface SplitSettlement {
  transactions: SplitTransaction[];
  shares: { name: string; shouldPay: number; paid: number }[];
  unpaid: number;
  overpaid: number;
  grandTotal: number;
  totalPaid: number;
  remainder: { amount: number; names: string[] } | null;
}

export function computeSplitSettlement(input: {
  grandTotal: number;
  mode: 'even' | 'weighted';
  members: SplitMember[];
}): SplitSettlement {
  const { mode } = input;
  // 總額與已付一律箝制為非負整數；權重 0 代表該成員不用付（被請客），不可轉成 1
  const grandTotal = Math.max(0, Math.round(Number.isFinite(input.grandTotal) ? input.grandTotal : 0));
  const seenNames = new Map<string, number>();
  const list = input.members.map((m) => {
    const baseName = (m.name ?? '').trim() || '成員';
    const seen = seenNames.get(baseName) ?? 0;
    seenNames.set(baseName, seen + 1);
    return {
      // 同名成員加序號，避免結算出現「A → A」的自我轉帳
      name: seen === 0 ? baseName : `${baseName} #${seen + 1}`,
      paid: Math.max(0, Math.round(Number.isFinite(m.paid) ? m.paid : 0)),
      weight: Number.isFinite(m.weight) ? Math.max(0, m.weight) : 1,
    };
  });

  const totalPaid = list.reduce((sum, m) => sum + m.paid, 0);
  const totalWeight = list.reduce((sum, m) => sum + (mode === 'weighted' ? m.weight : 1), 0);

  // 加權模式全員權重皆 0 時退回均分，避免全員應付 0、總額無人承擔
  const effectiveMode = mode === 'weighted' && totalWeight > 0 ? 'weighted' : 'even';
  const rawShares = list.map((m) =>
    effectiveMode === 'weighted'
      ? grandTotal * (m.weight / totalWeight)
      : list.length > 0
        ? grandTotal / list.length
        : 0,
  );
  const intShares = rawShares.map((s) => Math.floor(s));
  const leftover = grandTotal - intShares.reduce((a, b) => a + b, 0);
  const remainderNames: string[] = [];
  rawShares
    .map((s, i) => ({ i, frac: s - Math.floor(s) }))
    .sort((a, b) => b.frac - a.frac)
    .slice(0, Math.max(0, leftover))
    .forEach(({ i }) => {
      intShares[i]++;
      remainderNames.push(list[i].name);
    });

  const balances = list.map((m, i) => ({
    ...m,
    shouldPay: intShares[i],
    balance: m.paid - intShares[i], // 正 = 應收，負 = 應付
  }));

  const debtors = balances.filter((b) => b.balance < -0.1).sort((a, b) => a.balance - b.balance);
  const creditors = balances.filter((b) => b.balance > 0.1).sort((a, b) => b.balance - a.balance);

  const result: SplitTransaction[] = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];
    const amount = Math.min(Math.abs(debtor.balance), creditor.balance);
    if (amount > 0) {
      result.push({ from: debtor.name, to: creditor.name, amount: Math.round(amount) });
    }
    debtor.balance += amount;
    creditor.balance -= amount;
    if (Math.abs(debtor.balance) < 0.1) d++;
    if (creditor.balance < 0.1) c++;
  }

  // 已付不足：配對結束後仍為負的債務人，餘額直接付給店家
  debtors.slice(d).forEach((debtor) => {
    if (debtor.balance < -0.1) {
      result.push({ from: debtor.name, to: '店家', amount: Math.round(Math.abs(debtor.balance)) });
    }
  });
  // 已付超過：配對結束後仍為正的債權人，餘額由店家找錢
  creditors.slice(c).forEach((creditor) => {
    if (creditor.balance > 0.1) {
      result.push({ from: '店家', to: creditor.name, amount: Math.round(creditor.balance) });
    }
  });

  return {
    transactions: result,
    shares: balances.map((b) => ({ name: b.name, shouldPay: b.shouldPay, paid: b.paid })),
    unpaid: Math.max(0, grandTotal - totalPaid),
    overpaid: Math.max(0, totalPaid - grandTotal),
    grandTotal,
    totalPaid,
    remainder: leftover > 0 ? { amount: leftover, names: remainderNames } : null,
  };
}

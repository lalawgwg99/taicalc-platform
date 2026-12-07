// 租 vs 買比較邏輯（2026-12-07 自 RentVsBuy.vue 抽出，公式逐字保留；
// 已合併進房貸頁「租 vs 買」模式）。

export interface RentVsBuyInputs {
  homePriceWan: number; // 房價（萬）
  downWan: number; // 頭期款（萬）
  rate: number; // 房貸年利率 %
  loanYears: number;
  monthlyRent: number;
  years: number; // 比較年數
  homeAppr: number; // 房價年漲幅 %
  rentAppr: number; // 租金年漲幅 %
  investRate: number; // 頭期款投資報酬 %
}

export interface RentVsBuyResult {
  homePrice: number;
  down: number;
  loan: number;
  buyMonthly: number;
  carryMonthly: number;
  buyTotalMonthly: number;
  homeValue: number;
  remainingLoan: number;
  buyNetAsset: number;
  downInvest: number;
  rentNetAsset: number;
  totalRentPaid: number;
  diff: number;
}

export function calculateRentVsBuy(input: RentVsBuyInputs): RentVsBuyResult {
  const homePrice = input.homePriceWan * 10000;
  const down = input.downWan * 10000;
  const loan = Math.max(0, homePrice - down);

  // 買房：月付（本息平均攤還）
  const buyMonthly = (() => {
    const P = loan, Y = input.loanYears, r = (input.rate || 0) / 100 / 12;
    if (P <= 0) return 0;
    if (Y <= 0) return 0;
    if (r === 0) return P / (Y * 12);
    const n = Y * 12;
    const power = Math.pow(1 + r, n);
    return (P * r * power) / (power - 1);
  })();
  // 每月持有成本（房屋稅+地價稅+管理費 約房價 1%/年）
  const carryMonthly = homePrice * 0.01 / 12;
  const buyTotalMonthly = buyMonthly + carryMonthly;

  // 期末房產價值與剩餘貸款
  const homeValue = Math.round(homePrice * Math.pow(1 + (input.homeAppr || 0) / 100, input.years));
  const remainingLoan = (() => {
    const P = loan, r = (input.rate || 0) / 100 / 12, N = input.loanYears * 12, n = input.years * 12;
    if (P <= 0 || r === 0) return Math.max(0, P * (1 - n / N));
    const powerN = Math.pow(1 + r, N);
    const powerNn = Math.pow(1 + r, N - n);
    return Math.max(0, P * (powerN - powerNn) / (powerN - 1));
  })();
  const buyNetAsset = Math.max(0, homeValue - remainingLoan);

  // 租屋：頭期款投資增值 + 租金成長
  const downInvest = Math.round(down * Math.pow(1 + (input.investRate || 0) / 100, input.years));
  const rentNetAsset = downInvest;
  const totalRentPaid = (() => {
    const g = (input.rentAppr || 0) / 100, n = input.years, r0 = input.monthlyRent * 12;
    if (g === 0) return r0 * n;
    return Math.round(r0 * ((Math.pow(1 + g, n) - 1) / g));
  })();

  return {
    homePrice,
    down,
    loan,
    buyMonthly,
    carryMonthly,
    buyTotalMonthly,
    homeValue,
    remainingLoan,
    buyNetAsset,
    downInvest,
    rentNetAsset,
    totalRentPaid,
    diff: buyNetAsset - rentNetAsset,
  };
}

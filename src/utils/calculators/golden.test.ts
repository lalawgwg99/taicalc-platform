// 黃金測試（2026-12-20 建立）：41 支工具逐支鎖 3-5 組答案＋邊界。
// 期望值來源：官方範例／現有已驗證測試／手算公式（各段註明）。
// 改期望值必須附新來源；「改測試配合程式」無來源＝把 bug 祝福成規格，禁止。
// 本檔涵蓋 33 支有純函式工具；其餘 8 支（加班/股票/ETF配息/長期投資/
// 海外刷卡/外送/租金扣除/房屋稅）原無純函式，已抽函式後鎖在
// golden-extracted-a.test.ts 與 golden-extracted-b.test.ts。
import { describe, expect, it } from 'vitest';
import { calculateSalaryBreakdown } from './salary';
import { calculateInsurancePremiums } from './insurance';
import { calculateNetBonus, calculateWithholdingTax } from './yearEndBonus';
import { calculateMortgageResults, calculatePayment } from './mortgage';
import { calcElectricityCostSummary, NON_SUMMER_ELECTRICITY_RATES, SUMMER_ELECTRICITY_RATES } from './electricity';
import { calculateIncomeTax } from './incomeTax';
import { calculateLaborPensionTaxSaving } from './laborPension';
import { calculateLaborPension, calculateSeparation, calculateDebtConsolidation, calculateEstateTax, calculateGiftSplit, calculateParentalBenefits, calculateCarCost, calculateHomeCost } from './decisionTools';
import { calculateRentSubsidy, childrenMultiplier } from './rentSubsidy';
import { calculateUnemploymentBenefit } from './unemploymentBenefit';
import { calculateFreelanceTax, estimateWithholding } from './freelanceTax';
import { calculateDividendTax, calculateDividendCredit } from './dividendTax';
import { calculateRetirementCombined } from './retirementCombined';
import { calculateNationalPension } from './nationalPension';
import { calculateGainsTax, generalRate } from './realEstateGainsTax';
import { calculatePersonalLoan } from './personalLoan';
import { compareSnowballAvalanche } from './debtSnowball';
import { calcStudentLoan, annuityMonthlyPayment } from './studentLoan';
import { calculateBirthBenefits } from './birthBenefits';
import { calcChildMonthly, calcChildLifetime } from './childcareBenefit';
import { calculateParentalLeaveBenefit } from './parentalLeaveBenefit';
import { calcForeignCaregiverCost, calcInstitutionSubsidy, calculateCareBudget, copayAmount } from './carePolicy';
import { calcWaterBill } from './waterBill';
import { computeSplitSettlement } from './split';
import { calculateAirconSizing, acTaxRefund } from './airconSizing';
import { projectPlan } from '../../nestegg/engine/project';
import { defaultInput } from '../../nestegg/defaults';

describe('golden: salary 薪資實拿（勞保普通事故12%＋就保1%、健保5.17%級距表）', () => {
  it('月薪5萬實拿48015', () => {
    const r = calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 0 });
    expect(r.labor).toBe(1200); expect(r.health).toBe(785); expect(r.mNet).toBe(48015);
  });
  it('3萬/4萬', () => {
    expect(calculateSalaryBreakdown({ salary: 30000, bonusMonths: 0, pensionRate: 0 }).mNet).toBe(28717);
    expect(calculateSalaryBreakdown({ salary: 40000, bonusMonths: 0, pensionRate: 0 }).mNet).toBe(38336);
  });
  it('自提6%與上限封頂', () => {
    expect(calculateSalaryBreakdown({ salary: 50000, bonusMonths: 0, pensionRate: 6 }).mNet).toBe(44979);
    const r = calculateSalaryBreakdown({ salary: 300000, bonusMonths: 0, pensionRate: 6 });
    expect(r.laborGrade).toBe(45800); expect(r.pensionBasis).toBe(150000); expect(r.mNet).toBe(285100);
  });
  it('邊界0/負/NaN歸零', () => {
    expect(calculateSalaryBreakdown({ salary: 0, bonusMonths: 0, pensionRate: 0 }).mNet).toBe(0);
    expect(calculateSalaryBreakdown({ salary: -100, bonusMonths: 0, pensionRate: 0 }).mNet).toBe(0);
    expect(calculateSalaryBreakdown({ salary: NaN, bonusMonths: 0, pensionRate: 0 }).mNet).toBe(0);
  });
});

describe('golden: insurance 勞健保（級距36300手算）', () => {
  it('月薪35000員工', () => {
    const r = calculateInsurancePremiums({ salary: 35000, role: 'employee', dependents: 0 });
    expect(r.workerTotal).toBe(1507); expect(r.employerTotal).toBe(7238);
  });
  it('最低工資30900', () => {
    const r = calculateInsurancePremiums({ salary: 30900, role: 'employee', dependents: 0 });
    expect(r.workerTotal).toBe(1283); expect(r.employerTotal).toBe(6161);
  });
  it('工會自付60%（手算）', () => {
    expect(calculateInsurancePremiums({ salary: 35000, role: 'union', dependents: 0 }).workerTotal).toBe(3740);
  });
  it('邊界0與上限', () => {
    expect(calculateInsurancePremiums({ salary: 0, role: 'employee', dependents: 0 }).workerTotal).toBe(0);
    expect(calculateInsurancePremiums({ salary: 300000, role: 'employee', dependents: 0 }).workerTotal).toBe(5900);
  });
});

describe('golden: year-end-bonus 年終（起扣90501、補充2.11%）', () => {
  it('8萬不扣/10萬預扣5%', () => {
    expect(calculateNetBonus(80000, 45800)).toBe(80000);
    expect(calculateNetBonus(100000, 45800)).toBe(95000);
  });
  it('25萬含補充保費', () => { expect(calculateNetBonus(250000, 45800)).toBe(236091); });
  it('邊界90500/90501', () => {
    expect(calculateWithholdingTax(90500)).toBe(0);
    expect(calculateWithholdingTax(90501)).toBe(4525);
    expect(calculateNetBonus(0, 45800)).toBe(0);
  });
});

describe('golden: mortgage 房貸（等額本息公式）', () => {
  const B = { amountWan: 1000, years: 30, graceYears: 0, rate1: 2, rate2: 2, twoStageMode: false, stage1Months: 12, prepaymentMode: false, extraMonthly: 0, extraLump: 0, lumpYear: 3 };
  it('1000萬30年2%月付36962', () => {
    expect(Math.round(Number(calculatePayment(2, 360, 10000000)))).toBe(36962);
    expect(calculateMortgageResults(B).basePay).toBe(36962);
  });
  it('寬限3年', () => {
    const r = calculateMortgageResults({ ...B, rate1: 2.5, rate2: 2.5, graceYears: 3 });
    expect(r.gracePay).toBe(20833); expect(r.afterGracePay).toBe(42475);
  });
  it('邊界0利率/0金額', () => {
    expect(Number(calculatePayment(0, 120, 1200000))).toBe(10000);
    expect(calculateMortgageResults({ ...B, amountWan: 0 }).basePay).toBe(0);
  });
});

describe('golden: electricity 電費（台電級距、最低100）', () => {
  it('300度非夏620夏673', () => {
    expect(calcElectricityCostSummary(300, NON_SUMMER_ELECTRICITY_RATES).totalCost).toBe(620);
    expect(calcElectricityCostSummary(300, SUMMER_ELECTRICITY_RATES).totalCost).toBe(673);
  });
  it('350度非夏751（已核實值）', () => {
    expect(calcElectricityCostSummary(350, NON_SUMMER_ELECTRICITY_RATES).totalCost).toBe(751);
  });
  it('邊界0/負/超大', () => {
    expect(calcElectricityCostSummary(0, NON_SUMMER_ELECTRICITY_RATES).totalCost).toBe(100);
    expect(calcElectricityCostSummary(-50, NON_SUMMER_ELECTRICITY_RATES).totalCost).toBe(100);
    expect(calcElectricityCostSummary(2000000, NON_SUMMER_ELECTRICITY_RATES).totalCost).toBe(7026619);
  });
});

describe('golden: income-tax 綜所稅115年（免稅101000標扣136000薪扣227000）', () => {
  it('單身年薪100萬稅26800', () => {
    const r = calculateIncomeTax({ salaryIncome: 1000000 });
    expect(r.taxableIncome).toBe(536000); expect(r.netTax).toBe(26800);
  });
  it('扶養2未成年', () => {
    expect(calculateIncomeTax({ salaryIncome: 1000000, dependents: 2, minorChildren: 2 }).netTax).toBe(5650);
  });
  it('邊界空/負歸零', () => {
    expect(calculateIncomeTax({}).netTax).toBe(0);
    expect(calculateIncomeTax({ salaryIncome: -100 }).netTax).toBe(0);
  });
});

describe('golden: labor-pension 勞退自提節稅', () => {
  it('月薪66800自提6%稅率20%', () => {
    const r = calculateLaborPensionTaxSaving({ salary: 66800, currentAge: 40, retireAge: 65, pastYears: 10, selfRate: 6, taxRate: 20 });
    expect(r.selfMonthlyContribution).toBe(4008); expect(r.taxSavingYearly).toBe(9619);
  });
  it('自提0全零/上限級距150000', () => {
    expect(calculateLaborPensionTaxSaving({ salary: 45000, currentAge: 35, retireAge: 65, selfRate: 0, taxRate: 12 }).taxSavingYearly).toBe(0);
    expect(calculateLaborPensionTaxSaving({ salary: 999999, currentAge: 35, retireAge: 65, selfRate: 6, taxRate: 12 }).selfMonthlyContribution).toBe(9000);
  });
});

describe('golden: labor-insurance-pension 勞保年金（A/B式擇優、±4%/年）', () => {
  it('45800投保30年65歲月21297', () => {
    expect(calculateLaborPension(45800, 30, 65, true).monthly).toBe(21297);
  });
  it('提早60歲減20%/延後70歲加20%', () => {
    expect(calculateLaborPension(45800, 30, 60, true).monthly).toBe(17038);
    expect(calculateLaborPension(45800, 30, 70, true).monthly).toBe(25556);
  });
  it('A式與邊界', () => {
    expect(calculateLaborPension(29500, 10, 65, true).monthly).toBe(5286);
    expect(calculateLaborPension(0, 30, 65, true).monthly).toBe(0);
    expect(calculateLaborPension(100000, 30, 65, true).monthly).toBe(21297);
  });
});

describe('golden: rent-subsidy 租屋補助（內政部300億附表）', () => {
  const base = { countyId: 'taipei', familySize: 2, applicantAge: 30, familyMonthlyIncome: 100000, monthlyRent: 15000, lowIncome: 'none' as const, newlywed: 'none' as const, minorChildren: 0, legalHousing: true };
  it('台北2人月5000', () => { expect(calculateRentSubsidy(base).monthlySubsidy).toBe(5000); });
  it('低收加碼1.4倍11200/單身青年3600', () => {
    expect(calculateRentSubsidy({ ...base, lowIncome: 'low', monthlyRent: 20000 }).monthlySubsidy).toBe(11200);
    expect(calculateRentSubsidy({ ...base, familySize: 1, familyMonthlyIncome: 50000, monthlyRent: 12000 }).monthlySubsidy).toBe(3600);
  });
  it('邊界租金超上限0/低於補助以租金核計', () => {
    expect(calculateRentSubsidy({ ...base, monthlyRent: 56000 }).monthlySubsidy).toBe(0);
    expect(calculateRentSubsidy({ ...base, monthlyRent: 4000 }).monthlySubsidy).toBe(4000);
    expect(childrenMultiplier(0, false)).toBe(1);
  });
});

describe('golden: severance 資遣費（新制0.5月/年上限6月）', () => {
  it('15年上限6個月', () => {
    const r = calculateSeparation({ averageMonthlyWage: 60000, regularMonthlyWage: 60000, serviceYears: 15, noticeDaysGiven: 10, unusedLeaveDays: 5, workedDays: 15 });
    expect(r.severance).toBe(360000); expect(r.total).toBe(440000);
  });
  it('2年資遣6萬預告20天', () => {
    const r = calculateSeparation({ averageMonthlyWage: 60000, regularMonthlyWage: 60000, serviceYears: 2, noticeDaysGiven: 0, unusedLeaveDays: 0, workedDays: 0 });
    expect(r.severance).toBe(60000); expect(r.statutoryNoticeDays).toBe(20); expect(r.total).toBe(100000);
  });
  it('邊界負年資歸零', () => {
    expect(calculateSeparation({ averageMonthlyWage: 45000, regularMonthlyWage: 45000, serviceYears: -1, noticeDaysGiven: 0, unusedLeaveDays: 5, workedDays: 15 }).severance).toBe(0);
  });
});

describe('golden: unemployment 失業給付（60%上限50600）', () => {
  it('45800月27480領6月', () => {
    const r = calculateUnemploymentBenefit({ averageSalary: 45800, age: 30, disabled: false });
    expect(r.monthly).toBe(27480); expect(r.maxMonths).toBe(6); expect(r.maxTotal).toBe(164880);
  });
  it('45歲以上9月/扶養加給', () => {
    expect(calculateUnemploymentBenefit({ averageSalary: 45800, age: 50, disabled: false }).maxMonths).toBe(9);
    expect(calculateUnemploymentBenefit({ averageSalary: 45800, age: 30, disabled: false, dependents: 2 }).monthly).toBe(36640);
  });
  it('邊界超上限封頂/0歸零', () => {
    expect(calculateUnemploymentBenefit({ averageSalary: 200000, age: 30, disabled: false }).monthly).toBe(30360);
    expect(calculateUnemploymentBenefit({ averageSalary: 0, age: 30, disabled: false }).monthly).toBe(0);
  });
});

describe('golden: freelance-tax 接案報稅', () => {
  it('收入100萬費用率20% vs 實際35萬', () => {
    const r = calculateFreelanceTax({ grossIncome: 1000000, actualExpenses: 350000, expenseRate: 0.2 });
    expect(r.rateMethod.tax).toBe(28150); expect(r.actualMethod.tax).toBe(20650); expect(r.betterMethod).toBe('actual');
  });
  it('扣繳與補充保費門檻20000', () => {
    expect(estimateWithholding(100000)).toEqual({ withholdingTax: 10000, supplementaryPremium: 2110 });
    expect(estimateWithholding(19999).supplementaryPremium).toBe(0);
    expect(estimateWithholding(20000).supplementaryPremium).toBe(422);
  });
  it('邊界0收入', () => { expect(calculateFreelanceTax({ grossIncome: 0, actualExpenses: 0, expenseRate: 0.2 }).payableTax).toBe(0); });
});

describe('golden: dividend-tax 股利稅（抵減8.5%上限8萬/分離28%）', () => {
  it('股利10萬其他50萬合併省31500', () => {
    const r = calculateDividendTax(100000, 500000, '115');
    expect(r.combinedTotalTax).toBe(21500); expect(r.separateTotalTax).toBe(53000); expect(r.saving).toBe(31500);
  });
  it('高所得分離較省/抵減上限', () => {
    expect(calculateDividendTax(1000000, 5000000, '115').recommendation).toBe('separate');
    expect(calculateDividendCredit(2000000)).toBe(80000);
    expect(calculateDividendCredit(900000)).toBe(76500);
  });
  it('邊界0股利兩路相同', () => { expect(calculateDividendTax(0, 800000, '115').saving).toBe(0); });
});

describe('golden: estate-gift-tax 遺贈稅（115免稅244萬/1333萬）', () => {
  const z = { debts: 0, spouse: false, children: 0, parents: 0, disabled: 0, otherDeductions: 0 };
  it('贈與300萬稅56000', () => {
    expect(calculateEstateTax({ type: 'gift', gross: 3000000, ...z }).tax).toBe(56000);
  });
  it('遺產2000萬稅529000/116年贈與500萬227000', () => {
    expect(calculateEstateTax({ type: 'estate', gross: 20000000, ...z }).tax).toBe(529000);
    expect(calculateEstateTax({ type: 'gift', gross: 5000000, ...z, year: 116 }).tax).toBe(227000);
  });
  it('分年贈與省稅/邊界0', () => {
    expect(calculateGiftSplit({ gross: 10000000, debts: 0, otherDeductions: 0 }).saved).toBe(273000);
    expect(calculateEstateTax({ type: 'gift', gross: 0, ...z }).tax).toBe(0);
  });
});

describe('golden: retirement-planning 退休規劃（標準輸入已驗證）', () => {
  it('標準輸入投資40346955勞退4705023', () => {
    const input = structuredClone(defaultInput);
    (input as any).asOf = { year: 2026, month: 9 };
    (input as any).laborPension.voluntaryRate = 0.06;
    (input as any).laborInsurance.futureYearsMode = 'custom';
    (input as any).laborPension.futureYearsMode = 'custom';
    const r: any = projectPlan(input);
    expect(Math.round(r.projectedInvestmentAtRetirement)).toBe(40346955);
    expect(Math.round(r.lumpPensionAmountAtRetirement)).toBe(4705023);
  });
});

describe('golden: retirement-combined 退休金合併', () => {
  const base: any = { currentAge: 45, retirementAge: 65, laborInsuranceYears: 10, averageInsuredSalary: 45800, laborPensionClaimAge: 65, laborSavingsMonthlyWage: 45000, laborSavingsYears: 10, laborSavingsSelfRate: 0, nationalPensionYears: 5, targetMonthlyExpense: 50000, annualReturnRate: 4, currentYear: 2026 };
  it('勞保月21297國保B式1372', () => {
    const r = calculateRetirementCombined(base);
    expect(r.laborInsurance.monthly).toBe(21297); expect(r.nationalPension.monthly).toBe(1372);
  });
  it('投保薪資超上限封頂不變', () => {
    expect(calculateRetirementCombined({ ...base, averageInsuredSalary: 100000 }).laborInsurance.monthly).toBe(21297);
  });
});

describe('golden: national-pension 國民年金（月投保21103加計4049）', () => {
  it('2年A式4323/15年6107/35年B式9602', () => {
    expect(calculateNationalPension(2, 0).monthly).toBe(4323);
    expect(calculateNationalPension(15, 0).monthly).toBe(6107);
    expect(calculateNationalPension(35, 0).monthly).toBe(9602);
  });
  it('領勞保年金強制B式/邊界0', () => {
    expect(calculateNationalPension(10, 0, true).formula).toContain('B');
    expect(calculateNationalPension(0, 0).monthly).toBe(0);
  });
});

describe('golden: real-estate-gains 房地合一（45/35/20/15%）', () => {
  it('持有18月45%稅1485000', () => {
    const r = calculateGainsTax({ salePrice: 12000000, purchasePrice: 8000000, costs: 200000, landIncrement: 500000, holdingMonths: 18, selfUse: false });
    expect(r.taxableIncome).toBe(3300000); expect(r.tax).toBe(1485000);
  });
  it('自用滿6年逾400萬10%', () => {
    expect(calculateGainsTax({ salePrice: 25000000, purchasePrice: 15000000, costs: 200000, landIncrement: 800000, holdingMonths: 84, selfUse: true }).tax).toBe(500000);
  });
  it('級距邊界/虧損0', () => {
    expect(generalRate(24)).toBe(0.45); expect(generalRate(25)).toBe(0.35);
    expect(generalRate(121)).toBe(0.15);
    expect(calculateGainsTax({ salePrice: 5000000, purchasePrice: 8000000, costs: 0, landIncrement: 0, holdingMonths: 18, selfUse: false }).tax).toBe(0);
  });
});

describe('golden: car-cost 養車成本', () => {
  it('100萬車8年月17308', () => {
    const r = calculateCarCost({ price: 1000000, downPayment: 200000, annualRate: 3, loanYears: 5, years: 8, cc: 1800, fuel: 'gasoline', annualKm: 15000, efficiency: 14, energyPrice: 31, insuranceAnnual: 25000, maintenanceAnnual: 15000, parkingMonthly: 3000, resaleRate: 37 });
    expect(r.monthlyTrueCost).toBe(17308); expect(r.licenseTax).toBe(7120);
  });
  it('邊界負值不爆', () => {
    const r = calculateCarCost({ price: -1, downPayment: 0, annualRate: 3, loanYears: 5, years: -5, cc: -100, fuel: 'gasoline', annualKm: -1, efficiency: 14, energyPrice: 31, insuranceAnnual: -1, maintenanceAnnual: 0, parkingMonthly: 0, resaleRate: 37 });
    expect(r.total).toBeGreaterThanOrEqual(0);
  });
});

describe('golden: mortgage-owncost 買房持有成本', () => {
  it('範例月成本28795', () => {
    const r = calculateHomeCost({ assessedHouseValue: 2000000, houseTaxRate: 1.2, declaredLandValue: 1500000, landTaxRate: 0.2, mortgageBalance: 10000000, mortgageRate: 2.3, mortgageYears: 30, managementMonthly: 3000, repairAnnual: 50000, insuranceAnnual: 5000 });
    expect(r.houseTax).toBe(24000); expect(r.monthlyCost).toBe(28795);
  });
  it('無房貸年52000/邊界負值', () => {
    const r = calculateHomeCost({ assessedHouseValue: 1000000, houseTaxRate: 1.2, declaredLandValue: 500000, landTaxRate: 0.2, mortgageBalance: 0, mortgageRate: 0, mortgageYears: 0, managementMonthly: 2000, repairAnnual: 10000, insuranceAnnual: 5000 });
    expect(r.annualCost).toBe(52000);
  });
});

describe('golden: personal-loan 信貸（法定上限16%）', () => {
  it('30萬6%36期月9127', () => {
    const r = calculatePersonalLoan({ amount: 300000, annualRate: 6, months: 36 });
    expect(r.payment).toBe(9127); expect(r.totalInterest).toBe(28557);
  });
  it('利率99箝16/0利率', () => {
    expect(calculatePersonalLoan({ amount: 300000, annualRate: 99, months: 36 }).apr).toBe(16);
    expect(calculatePersonalLoan({ amount: 120000, annualRate: 0, months: 12 }).payment).toBe(10000);
    expect(calculatePersonalLoan({ amount: 0, annualRate: 6, months: 12 }).payment).toBe(0);
  });
});

describe('golden: debt-consolidation 債務整合', () => {
  it('整合後月付降總成本降', () => {
    const r = calculateDebtConsolidation([{ balance: 828931, months: 62, payment: 17385 }], 6, 7, 0, 0, 0);
    expect(r.newPayment).toBe(12109); expect(r.monthlySavings).toBe(5276);
  });
  it('邊界全0不殘留開辦費', () => {
    const r = calculateDebtConsolidation([{ balance: 0, months: 0, payment: 0 }], 6, 7, 5000, 0, 0);
    expect(r.newPayment).toBe(0);
  });
});

describe('golden: debt-snowball 雪球雪崩', () => {
  it('預設三筆雪崩省1362', () => {
    const r = compareSnowballAvalanche([
      { name: '信用卡循環', balance: 150000, annualRate: 15, minPayment: 3000 },
      { name: '信貸', balance: 60000, annualRate: 8, minPayment: 5000 },
      { name: '車貸', balance: 300000, annualRate: 5, minPayment: 8000 },
    ], 5000);
    expect(r.snowball.totalInterest).toBe(46077);
    expect(r.avalanche.totalInterest).toBe(44715);
    expect(r.interestSaved).toBe(1362);
  });
  it('邊界付不出利息標記', () => {
    const r = compareSnowballAvalanche([{ name: '信用卡循環', balance: 100000, annualRate: 15, minPayment: 1000 }], 0);
    expect(r.snowball.exceededLimit).toBe(true);
  });
});

describe('golden: student-loan 就學貸款（0.775%）', () => {
  it('29萬8學期月3116', () => {
    const r = calcStudentLoan({ totalAmount: 290000, semesters: 8, annualRatePct: 0.775, graduationDate: '2026-06-30', grace: 'current' });
    expect(r.months).toBe(96); expect(r.monthlyPayment).toBe(3116); expect(r.totalInterest).toBe(9136);
  });
  it('年金公式/0利率', () => {
    expect(Math.round(annuityMonthlyPayment(400000, 0.775, 96))).toBe(4299);
    expect(annuityMonthlyPayment(120000, 0, 12)).toBe(10000);
  });
});

describe('golden: birth-benefits 生育三筆錢（每胎10萬）', () => {
  it('投保45800範例合計469453', () => {
    const r = calculateBirthBenefits({ monthlySalary: 45800, averageInsuredSalary: 45800, babies: 1, tenureOver6Months: true, maternitySystem: '2027', selfLeaveMonths: 6 });
    expect(r.maternityBenefit).toBe(91600); expect(r.birthSubsidy).toBe(8400); expect(r.grandTotal).toBe(469453);
  });
  it('雙胞胎/投保封頂', () => {
    expect(calculateBirthBenefits({ monthlySalary: 45800, averageInsuredSalary: 45800, babies: 2, tenureOver6Months: true, maternitySystem: '2027', selfLeaveMonths: 6 }).birthTotal).toBe(200000);
    expect(calculateBirthBenefits({ monthlySalary: 60000, averageInsuredSalary: 60000, babies: 1, tenureOver6Months: true, maternitySystem: '2027', selfLeaveMonths: 6 }).appliedInsuredSalary).toBe(50600);
  });
});

describe('golden: childcare-benefit 育兒補助', () => {
  it('新生兒自己帶月10000', () => {
    expect(calcChildMonthly({ ageYears: 0, birthOrder: 1, care0to2: 'self', kindergarten: 'public' } as any, 'plan2027').netMonthly).toBe(10000);
  });
  it('終身合計1252000/現行制172000', () => {
    const c = { ageYears: 0, birthOrder: 1, care0to2: 'self', kindergarten: 'public' } as any;
    expect(calcChildLifetime(c, 'plan2027').netLifetime).toBe(1252000);
    expect(calcChildLifetime(c, 'current2026').netLifetime).toBe(172000);
  });
});

describe('golden: parental-benefit 育嬰津貼合併版', () => {
  it('投保40000雙親', () => {
    const r = calculateParentalBenefits({ insuredSalary: 40000, parent1Months: 8, parent2Months: 6, childOrder: 2, allowanceMonths: 12, publicCare: false });
    expect(r.leaveBenefit).toBe(384000); expect(r.allowanceMonthly).toBe(6000);
  });
  it('投保封頂45800', () => {
    expect(calculateParentalBenefits({ insuredSalary: 100000, parent1Months: 6, parent2Months: 6, childOrder: 1, allowanceMonths: 30, publicCare: false }).appliedInsuredSalary).toBe(45800);
  });
});

describe('golden: parental-leave-benefit 留停津貼（勞保局範例36300）', () => {
  it('官方範例月29040', () => {
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: 36300, months: 3 } }).self.monthlyTotal).toBe(29040);
  });
  it('上限45800月36640/捨入邊界', () => {
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: 45800, months: 6 } }).self.monthlyTotal).toBe(36640);
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: 29503, months: 1 } }).self.monthlyTotal).toBe(23603);
    expect(calculateParentalLeaveBenefit({ self: { averageSalary: 0, months: 6 } }).self.total).toBe(0);
  });
});

describe('golden: care-foreign 外籍看護', () => {
  it('月薪2萬加班4天月26352', () => {
    expect(calcForeignCaregiverCost({ monthlyWage: 20000, overtimeDays: 4, useAgency: true, agencyIntroFee: 20000 }).monthlyTotal).toBe(26352);
  });
});

describe('golden: care-institution 住宿機構補助', () => {
  it('重度月15000年180000', () => {
    const r = calcInstitutionSubsidy({ institution: 'nursing', qualify: 'cms4', monthlyFee: 45000, months: 12, transition: false } as any);
    expect(r.monthlySubsidy).toBe(15000); expect(r.annualSubsidy).toBe(180000);
  });
  it('補助不超過自付/不符合0', () => {
    expect(calcInstitutionSubsidy({ institution: 'ltc', qualify: 'disability', monthlyFee: 10000, months: 12, transition: false } as any).annualSubsidy).toBe(120000);
    expect(calcInstitutionSubsidy({ institution: 'nursing', qualify: 'none', monthlyFee: 45000, months: 12, transition: false } as any).annualSubsidy).toBe(0);
  });
});

describe('golden: care-home-vs-institution 長照自付（捨去紅線）', () => {
  it('CMS4一般戶自付3907', () => {
    expect(calculateCareBudget(4, 'general', 'home-care', { transportRegion: 'region1' } as any).outOfPocketMonthly).toBe(3907);
    expect(copayAmount(18580, 0.16)).toBe(2972);
  });
  it('CMS1未失能0/低收0', () => {
    expect(calculateCareBudget(1, 'general', 'home-care').outOfPocketMonthly).toBe(0);
    expect(calculateCareBudget(4, 'low', 'home-care').outOfPocketMonthly).toBe(0);
  });
});

describe('golden: water-bill 水費（台水/北水官網例）', () => {
  it('台水隔月110度1232', () => {
    expect(calcWaterBill({ supplier: 'taiwan', cycle: 'bimonthly', usageM3: 110, meterMm: 20, sewerConnected: false, sewerRatePerM3: 0, cleaningRatePerM3: 0 } as any).total).toBe(1232);
  });
  it('北水25度340/邊界0度基本費', () => {
    expect(calcWaterBill({ supplier: 'taipei', cycle: 'monthly', usageM3: 25, meterMm: 20, sewerConnected: true, sewerRatePerM3: 5, cleaningRatePerM3: 0 } as any).total).toBe(340);
    expect(calcWaterBill({ supplier: 'taiwan', cycle: 'monthly', usageM3: 0, meterMm: 20, sewerConnected: false, sewerRatePerM3: 0, cleaningRatePerM3: 0 } as any).total).toBe(36);
  });
});

describe('golden: split 分帳', () => {
  it('1200三人均分', () => {
    const r = computeSplitSettlement({ grandTotal: 1200, mode: 'even', members: [{ name: 'A', paid: 1200, weight: 1 }, { name: 'B', paid: 0, weight: 1 }, { name: 'C', paid: 0, weight: 1 }] } as any);
    expect(r.shares.map((s: any) => s.shouldPay)).toEqual([400, 400, 400]);
  });
  it('1000三人餘數/權重', () => {
    const r = computeSplitSettlement({ grandTotal: 1000, mode: 'even', members: [{ name: 'A', paid: 1000, weight: 1 }, { name: 'B', paid: 0, weight: 1 }, { name: 'C', paid: 0, weight: 1 }] } as any);
    expect(r.shares.map((s: any) => s.shouldPay)).toEqual([334, 333, 333]);
    const w = computeSplitSettlement({ grandTotal: 1200, mode: 'weighted', members: [{ name: 'A', paid: 1200, weight: 2 }, { name: 'B', paid: 0, weight: 1 }, { name: 'C', paid: 0, weight: 1 }] } as any);
    expect(w.shares.map((s: any) => s.shouldPay)).toEqual([600, 300, 300]);
  });
});

describe('golden: aircon-sizing 冷氣坪數', () => {
  it('5坪建議2.8kW', () => {
    const r = calculateAirconSizing({ ping: 5 });
    expect(r.suggestedSizeKw).toBe(2.8); expect(r.taxRefund).toBe(1600);
  });
  it('西曬頂樓4.1/邊界0坪', () => {
    expect(calculateAirconSizing({ ping: 5, westSun: true, topFloor: true }).suggestedSizeKw).toBe(4.1);
    expect(calculateAirconSizing({ ping: 0 }).hasInput).toBe(false);
    expect(acTaxRefund(3.6)).toBe(2000); expect(acTaxRefund(3.59)).toBe(1600);
  });
});

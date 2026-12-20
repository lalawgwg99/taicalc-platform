// 加班費試算邏輯（自 OvertimeCalculator.vue 抽出，公式與箝制逐字保留，行為零改變）。

export type OvertimeType = 'weekday' | 'restday' | 'holiday';

export interface OvertimeInputs {
  monthlySalary: number;
  monthlyHours: number;
  type: OvertimeType;
  weekdayHours1?: number;
  weekdayHours2?: number;
  restdayHours1?: number;
  restdayHours2?: number;
  restdayHours3?: number;
  holidayHours1?: number;
  holidayHours2?: number;
}

export interface OvertimeResult {
  exactHourlyRate: number;
  baseHourlyRate: number;
  currentOvertimePay: number;
  currentHours: number;
  effectiveRate: number;
  overtimeMultiple: string;
}

// 各段時數箝制在法定分段上限內（type=text 的 max 屬性無效，須在計算層箝制）
export const clampOvertimeHours = (v: number | undefined, cap: number): number =>
  Math.min(Math.max(Number(v) || 0, 0), cap);

export function calculateOvertime(input: OvertimeInputs): OvertimeResult {
  // 時薪以精確值計算、最後才四捨五入（先四捨五入時薪會系統性差 1~2 元）；顯示用四捨五入值
  const salary = Math.max(0, Number.isFinite(input.monthlySalary) ? input.monthlySalary : 0);
  const hours = input.monthlyHours > 0 ? input.monthlyHours : 240;
  const exactHourlyRate = salary / hours;
  const baseHourlyRate = Math.round(exactHourlyRate);

  // 休息日出勤依實際時數核實計算（勞基法第 24 條第 2 項；2018/3/1 起取消
  // 「未滿 4 小時以 4 小時計」擬制，勞動部修法說明）。倍率：前 2 小時 4/3、
  // 第 3 至 8 小時 5/3、第 9 至 12 小時 8/3。
  const wd1 = clampOvertimeHours(input.weekdayHours1, 2);
  const wd2 = clampOvertimeHours(input.weekdayHours2, 2);
  const rd1 = clampOvertimeHours(input.restdayHours1, 2);
  const rd2 = clampOvertimeHours(input.restdayHours2, 6);
  const rd3 = clampOvertimeHours(input.restdayHours3, 4);
  const hol1 = clampOvertimeHours(input.holidayHours1, 8);
  const hol2 = clampOvertimeHours(input.holidayHours2, 4);

  const base = exactHourlyRate;
  let currentOvertimePay: number;
  let currentHours: number;
  if (input.type === 'weekday') {
    currentOvertimePay = Math.round(base * (4 / 3) * wd1 + base * (5 / 3) * wd2);
    currentHours = wd1 + wd2;
  } else if (input.type === 'restday') {
    currentOvertimePay = Math.round(base * (4 / 3) * rd1 + base * (5 / 3) * rd2 + base * (8 / 3) * rd3);
    currentHours = rd1 + rd2 + rd3;
  } else {
    const regularHolidayPay = hol1 > 0 ? base * 8 : 0;
    const extraHours = hol2;
    const extraPay = base * (4 / 3) * Math.min(2, extraHours)
      + base * (5 / 3) * Math.max(0, extraHours - 2);
    currentOvertimePay = Math.round(regularHolidayPay + extraPay);
    currentHours = hol1 + hol2;
  }

  const effectiveRate = currentHours > 0 ? Math.round(currentOvertimePay / currentHours) : 0;
  const overtimeMultiple = currentHours > 0 && exactHourlyRate > 0
    ? (effectiveRate / exactHourlyRate).toFixed(2)
    : '—';

  return { exactHourlyRate, baseHourlyRate, currentOvertimePay, currentHours, effectiveRate, overtimeMultiple };
}

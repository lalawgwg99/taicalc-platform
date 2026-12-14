import { describe, expect, it } from "vitest";
import { defaultInput } from "../defaults";
import { projectPlan, projectScenarios } from "./project";
import { summarizeResult } from "./result-summary";
import { runMonteCarlo } from "./monte-carlo";
import type { PlanningInput } from "../domain/types";

/**
 * 退休規劃標準輸入對照（2026-12-15 NestEgg 整合）：與獨立站 0050life 引擎同輸入實跑數字逐項一致，
 * 鎖住 12 月稽核修正同步後的引擎行為。基準 2026/9、民國 80/4 生、65 退 90 規劃、生活費 5 萬、
 * 通膨 2%、勞保 10+29 年薪資 45,800、勞退餘額 30 萬自提 6% 一次領、0050 市值 100 萬月投 2 萬
 * 報酬 8% 費用 0.3%、退休報酬 5%。
 */
function standardInput(): PlanningInput {
  const input = structuredClone(defaultInput);
  input.asOf = { year: 2026, month: 9 };
  input.laborPension.voluntaryRate = 0.06;
  input.laborInsurance.futureYearsMode = "custom";
  input.laborPension.futureYearsMode = "custom";
  return input;
}

describe("退休規劃標準輸入（與 0050life 引擎對照）", () => {
  it("核心數字逐項一致", () => {
    const result = projectPlan(standardInput());
    const summary = summarizeResult(result);
    expect(Math.round(result.projectedInvestmentAtRetirement)).toBe(40_346_955);
    expect(Math.round(result.lumpPensionAmountAtRetirement)).toBe(4_705_023);
    expect(Math.round(summary.available)).toBe(25_077_955);
    expect(Math.round(summary.target)).toBe(5_077_655);
    expect(Math.round(summary.gap)).toBe(0);
    expect(Math.round(result.laborInsurance.initialMonthlyNominal)).toBe(49_737);
    expect(runMonteCarlo(result).successRate).toBe(1);
    expect(projectScenarios(standardInput()).map((s) => Math.round(s.result.projectedRetirementAssetsAtRetirement)))
      .toEqual([32_317_378, 45_051_978, 64_684_059]);
  });

  it("glide path 以退休報酬為錨點微調：期末實質資產低於不開", () => {
    const base = projectPlan(standardInput());
    const glideInput = standardInput();
    glideInput.investment.assetAllocation!.glidePathEnabled = true;
    const glide = projectPlan(glideInput);
    expect(Math.round(base.endingPortfolioReal)).toBe(38_358_387);
    expect(Math.round(glide.endingPortfolioReal)).toBe(34_466_311);
  });

  it("現在就退休（生日已過）：勞退一次領計入退休資產", () => {
    const input = standardInput();
    input.profile.birthYearROC = 50;
    input.profile.retirementAge = 65;
    input.laborInsurance.claimAge = 65;
    input.laborPension.claimAge = 65;
    input.laborInsurance.insuredYearsNow = 30;
    input.laborInsurance.insuredYearsFuture = 0;
    input.laborPension.seniorityYearsNow = 20;
    input.laborPension.seniorityYearsFuture = 0;
    const result = projectPlan(input);
    expect(Math.round(result.lumpPensionAmountAtRetirement)).toBe(300_000);
    expect(Math.round(result.projectedRetirementAssetsAtRetirement)).toBe(1_300_000);
  });
});

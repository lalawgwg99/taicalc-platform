export const toolHelp: Record<string, [string, string, string]> = {
  '/tools/salary-calculator': ['月薪填稅前金額，勞健保自動扣除', '年終填月數，例如 2 個月就填 2', '不確定自提比例，可先維持 0%'],
  '/tools/income-tax-calculator': ['先填全年薪資，不是每月薪資', '沒有股利、利息或租金就填 0', '列舉扣除不確定，可先用標準扣除額'],
  '/tools/mortgage-calculator': ['貸款總額以「萬元」輸入', '先填年限與銀行提供的利率', '不懂寬限期或提前還款可先保持 0'],
  '/tools/electricity-calculator': ['有帳單就直接填本期用電度數', '估冷氣電費時選電器、功率與每日時數', '不知道功率，可先選常見電器預設'],
  '/tools/split-calculator': ['先填總金額與參與者', '有人多付時，再填各自已付款', '結果會整理成誰應轉給誰'],
  '/tools/delivery-income-calculator': ['填平台顯示的總收入', '再填總工時與總里程', '油價與油耗不知道，可先用畫面預設'],
  '/tools/car-cost-calculator': ['先填車價、頭期款與預計持有年數', '油耗可查原廠資料，不確定先用接近車型', '殘值會依持有年數自動估算，不用填'],
  '/tools/severance-calculator': ['平均工資看離職前 6 個月工資總額', '年資可填小數，例如 3 年 6 個月填 3.5', '不是資遣或有舊制年資，需另外確認'],
  '/tools/debt-consolidation-calculator': ['每筆填餘額、剩餘期數與目前月付，利率會自動推算', '新方案填銀行提供的利率與期數', '開辦費和違約金沒有就填 0'],
  '/tools/labor-insurance-pension-calculator': ['填勞保年資，不是勞退年資', '平均投保薪資可先參考投保紀錄', '請領年齡不同，月領金額也會改變'],
  '/tools/estate-gift-tax-calculator': ['先選遺產或贈與情境', '填財產總額，再填符合條件的扣除額', '不知道可扣項目時不要自行猜測'],
  '/tools/rent-deduction-calculator': ['先填每月租金與承租月數', '有領租金補貼要填金額，申報時會先減掉', '稅率不知道，可用全年所得淨額推算'],
  '/tools/refinance-calculator': ['先填目前餘額、利率與剩餘年期', '違約金看原契約綁約條款，過綁約期填 0', '新年期先跟剩餘年期填一樣，看同年期對照最準'],
  '/tools/house-tax-calculator': ['房屋評定現值看稅單上的數字，不是買賣市價', '自住要三項齊全：沒出租或營業、實際居住並設戶籍、全國 3 戶以內', '非自住是全數累進：戶數跳級距，全部房屋一起按新稅率算'],
  '/tools/overseas-card-calculator': ['先選目的地，日韓泰專屬卡只在對應國家適用', '回饋率是常態可達水準，登錄與新戶加碼沒有計入', '手續費不是每家都 1.5%，雙幣卡或 JCB 卡可改數字對照'],
  '/tools/parental-benefit-calculator': ['先填投保薪資與預計留停月數', '選擇父母各自可能請領期間', '地方補助不同，結果仍需向所在地確認'],
  '/tools/long-term-investing-calculator': ['只要先填目前金額、每月投入與年限', '報酬不知道就選保守、中性或成長估算', '費用比較用「總費用率」，兩檔先用同一個報酬假設'],
  '/tools/stock-calculator': ['填實際買進價、股數與預計賣出價', '一張台股通常是 1,000 股', '股利沒有或不計入時填 0'],
  '/tools/overtime-calculator': ['先填月薪', '依平日、休息日或國定假日填加班時數', '不確定假別時，先看出勤紀錄或公司行事曆'],
  '/tools/insurance-calculator': ['先選受僱、自營或其他投保身分', '填月薪，工具會對應投保級距', '眷口只填依附在你名下的人數'],
  '/tools/labor-pension-calculator': ['填月薪、年齡、退休年齡與已提繳年資', '年資不知道可去勞保局 e 化服務系統查', '自提不知道可先比較 0% 與 6%'],
};

export const defaultToolHelp: [string, string, string] = [
  '先填你確定的金額與期間',
  '有預設的欄位可先保留；沒有的加計項目通常可填 0',
  '看結果旁的提醒，再決定是否調整進階條件',
];

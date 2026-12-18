// /track 缺口時間軸畫面（階段三）：吃 timeline.ts 模型渲染，
// 少框（細線＋留白分區）、墨色深淺不用紅綠判好壞、觸控 ≥44px、方角按鈕。
// 數字只存在這台裝置；補填值存 taicalc-timeline-v1，不註冊、不上傳。
import { platformGovernance } from '../data/regulatoryMetadata';
import { loadRemembered } from './rememberInput';
import { loadSavedResults } from './savedResults';
import { buildShareUrl } from './shareLink';
import {
  buildTimelineModel,
  loadTimelineOverrides,
  saveTimelineOverrides,
  RETIREMENT_TOOL_PATH,
  SALARY_TOOL_PATH,
  type MinimalAction,
  type TimelineModel,
} from './timeline';
import { cardDataFromModel, drawTimelineCard, timelineCardFilename } from './timelineCard';

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c] as string));
const fmt = (v: number) => `$${Math.round(v).toLocaleString('zh-TW')}`;
const fmtDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
};

const track = (name: string, params?: Record<string, string>) => {
  try {
    (window as any).taicalcTrackEvent?.(name, params);
  } catch {
    /* 量測失敗不擋功能 */
  }
};

const linkCls =
  'inline-flex min-h-[44px] items-center text-sm font-bold text-[#1D4B34] underline underline-offset-4';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center bg-[#1D4B34] px-5 text-sm font-bold text-white';
const ghostBtnCls =
  'inline-flex min-h-[44px] items-center justify-center border border-[#1D4B34] px-5 text-sm font-bold text-[#1D4B34]';
const inputCls = 'min-h-[44px] w-full border border-[#C9C2AE] bg-white px-3 text-[15px] text-ink-700 tabular-nums';

function sourceLine(savedDate?: string, savedParamVersion?: string): string {
  const parts: string[] = [];
  if (savedDate) parts.push(`${fmtDate(savedDate)} 存下`);
  if (savedParamVersion && savedParamVersion !== platformGovernance.version) {
    parts.push(`已用目前參數（${platformGovernance.version}）重算，與存下時（${savedParamVersion}）可能不同`);
  } else {
    parts.push(`已用目前參數（${platformGovernance.version}）重算`);
  }
  return parts.join('・');
}

interface NodeHtml {
  dot: 'now' | 'future' | 'gold' | 'dashed';
  html: string;
}

function nodeList(nodes: NodeHtml[]): string {
  const dotCls = (dot: NodeHtml['dot']) =>
    dot === 'now'
      ? 'bg-[#1D4B34] border-[#1D4B34]'
      : dot === 'gold'
        ? 'bg-[#A58436] border-[#A58436]'
        : dot === 'dashed'
          ? 'bg-[#FDFCF8] border-[#AAA392]'
          : 'bg-[#FDFCF8] border-[#1D4B34]';
  return `<ol class="relative ml-2 border-l border-[#E3DCCB]" aria-label="退休缺口時間軸">
    ${nodes
      .map(
        (n) => `<li class="relative pb-9 pl-8 last:pb-2">
          <span aria-hidden="true" class="absolute -left-[8px] top-1.5 h-4 w-4 rounded-full border-2 ${dotCls(n.dot)}"></span>
          ${n.html}
        </li>`,
      )
      .join('')}
  </ol>`;
}

const labelHtml = (text: string) => `<p class="text-sm font-semibold tracking-wide text-ink-500">${esc(text)}</p>`;
const valueHtml = (text: string, big = false) =>
  `<p class="${big ? 'text-[44px]' : 'text-[28px]'} font-bold leading-tight text-ink-800 tabular-nums">${esc(text)}</p>`;
const noteHtml = (text: string) => `<p class="mt-1 text-sm leading-6 text-ink-500">${esc(text)}</p>`;

function salaryNodes(model: TimelineModel): NodeHtml[] {
  const s = model.salary;
  if (!s) return [];
  const nodes: NodeHtml[] = [];
  nodes.push({
    dot: 'now',
    html: `${labelHtml('現在・每月實拿')}
      ${valueHtml(fmt(s.monthlyNet))}
      ${noteHtml('扣掉勞健保與勞退自提後，每個月真正進帳的錢（未扣年度所得稅）。')}
      <p class="mt-1 text-xs leading-5 text-ink-400">${s.source === 'remembered' ? '上次輸入，尚未存檔。' : esc(sourceLine(s.savedDate, s.savedParamVersion))}</p>
      <a href="${esc(s.href)}" class="${linkCls}">回薪資試算調整 →</a>`,
  });

  const r = model.retirement?.result;
  const compareLine =
    r && s.monthlySave !== null
      ? r.monthlyGap > 0
        ? r.flags.needsLumpSum
          ? `缺口需一次補足約 ${fmt(r.requiredCapital)}；你目前每月可存 ${fmt(s.monthlySave)}。`
          : `退休缺口每月需再存 ${fmt(r.requiredMonthlySaving)}，你目前每月可存 ${fmt(s.monthlySave)}。`
        : '三筆退休金已達目標生活費。'
      : '';
  const expenseNote =
    s.monthlyExpense === null
      ? '還不知道你的每月支出，填了才算得出每月可存。'
      : s.expenseMayBeDefault
        ? `支出用的是 ${fmt(s.monthlyExpense)}，這是薪資頁的預設值——改成你的實際支出會更準。`
        : `依你填的每月支出 ${fmt(s.monthlyExpense)} 估算。`;
  nodes.push({
    dot: 'future',
    html: `${labelHtml(s.monthlySave !== null && s.monthlySave < 0 ? '每月赤字' : '每月可存')}
      ${s.monthlySave !== null ? valueHtml(fmt(Math.abs(s.monthlySave))) : valueHtml('—')}
      ${noteHtml(expenseNote)}
      ${compareLine ? noteHtml(compareLine) : ''}
      <form data-expense-form class="mt-2 flex max-w-sm items-end gap-2">
        <div class="min-w-0 flex-1">
          <label for="tl-expense" class="text-xs font-medium text-ink-500">每月支出（元）</label>
          <input id="tl-expense" name="expense" type="number" inputmode="numeric" min="0" step="500"
            value="${s.monthlyExpense !== null ? Math.round(s.monthlyExpense) : ''}" placeholder="例如 25000" class="${inputCls}" />
        </div>
        <button type="submit" class="${ghostBtnCls} shrink-0">更新</button>
      </form>
      <p class="mt-1 text-xs leading-5 text-ink-400">只存在這台裝置的瀏覽器，不用註冊、不上傳。</p>`,
  });
  return nodes;
}

function retirementNodes(model: TimelineModel): NodeHtml[] {
  const node = model.retirement;
  if (!node) return [];
  const { input, result } = node;
  const nodes: NodeHtml[] = [];

  nodes.push({
    dot: 'future',
    html: `${labelHtml('距退休')}
      ${valueHtml(`${Math.round(result.yearsToRetirement)} 年`)}
      ${noteHtml(`目前 ${Math.round(result.currentAge)} 歲，預計 ${Math.round(result.effectiveRetirementAge)} 歲退休${node.retireAgeOverridden ? '（你在這裡改過）' : ''}。`)}
      <form data-retire-form class="mt-2 flex max-w-sm items-end gap-2">
        <div class="min-w-0 flex-1">
          <label for="tl-retire-age" class="text-xs font-medium text-ink-500">預計退休年齡（歲）</label>
          <input id="tl-retire-age" name="retireAge" type="number" inputmode="numeric" min="0" max="100" step="1"
            value="${Math.round(input.retirementAge)}" class="${inputCls}" />
        </div>
        <button type="submit" class="${ghostBtnCls} shrink-0">重算</button>
      </form>`,
  });

  const breakdown = [
    `勞保年金 ${fmt(result.laborInsurance.monthly)}（${result.laborInsurance.startAge} 歲起）`,
    `勞退月領 ${fmt(result.laborSavings.monthly)}（${result.laborSavings.claimAge} 歲起）`,
    `國民年金 ${fmt(result.nationalPension.monthly)}（65 歲起）`,
  ].join('・');
  nodes.push({
    dot: 'future',
    html: `${labelHtml('退休後每月領')}
      ${valueHtml(fmt(result.totalMonthly))}
      ${noteHtml(`${breakdown}。合計是三筆都開始領之後的每月金額。`)}
      ${node.warnings.map((w) => `<p class="mt-1 text-xs leading-5 text-[#7A5C1E]">${esc(w)}</p>`).join('')}
      <p class="mt-1 text-xs leading-5 text-ink-400">${esc(sourceLine(node.savedDate, node.savedParamVersion))}・報酬率假設 ${input.annualReturnRate}%（假設，不是保證）</p>
      <a href="${esc(node.href)}" class="${linkCls}">回退休合併試算調整年資與目標 →</a>`,
  });

  const gap = result.monthlyGap;
  nodes.push({
    dot: 'gold',
    html: `${labelHtml(gap > 0 ? '目標與缺口' : '目標與緩衝')}
      ${valueHtml(gap > 0 ? `每月還差 ${fmt(gap)}` : `已達目標，還多 ${fmt(result.totalMonthly - result.targetMonthlyExpense)}`, true)}
      ${noteHtml(`目標生活費 ${fmt(result.targetMonthlyExpense)}/月${node.targetOverridden ? '（你在這裡改過）' : ''}，三筆退休金約 cover 目標的 ${Math.round(result.coverageRate)}%。${gap > 0 && !result.flags.needsLumpSum ? `從現在每月需再存 ${fmt(result.requiredMonthlySaving)}（報酬率假設 ${input.annualReturnRate}%）。` : ''}`)}
      <a href="${esc(node.href)}" class="${linkCls}">回工具改目標生活費 →</a>`,
  });
  return nodes;
}

function actionsHtml(model: TimelineModel): string {
  if (!model.retirement) return '';
  const reached = model.retirement.result.monthlyGap <= 0;
  const row = (a: MinimalAction) => `
    <div class="border-b border-[#E3DCCB] py-4 last:border-0">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p class="text-[15px] font-bold text-ink-700">${esc(a.title)}</p>
        ${
          a.applicable && !reached
            ? `<p class="whitespace-nowrap text-[15px] font-bold text-ink-800 tabular-nums">缺口 ${fmt(a.gapBefore)} → ${fmt(a.gapAfter)}<span class="ml-1 font-semibold text-ink-500">縮小 ${fmt(a.shrink)}</span></p>`
            : a.applicable
              ? `<p class="whitespace-nowrap text-[15px] font-bold text-ink-800 tabular-nums">緩衝再多 ${fmt(a.buffer)}/月</p>`
              : `<p class="text-[15px] font-semibold text-ink-400">不適用</p>`
        }
      </div>
      <p class="mt-1 text-sm leading-6 text-ink-500">${esc(a.applicable ? a.detailLine : a.reason || '')}</p>
      ${a.applicable ? `<p class="mt-0.5 text-sm leading-6 text-ink-400">代價：${esc(a.costLine)}</p>` : ''}
      ${a.applicable ? `<a href="${esc(a.href)}" data-action-id="${esc(a.id)}" class="${linkCls}">用這個數字去工具看 →</a>` : ''}
    </div>`;
  return `<aside class="lg:sticky lg:top-6" aria-label="最小動作">
    <h3 class="text-lg font-bold text-ink-800">${reached ? '想再多一點緩衝，可以這樣' : '改一個數字，缺口變多少'}</h3>
    <p class="mt-1 text-sm leading-6 text-ink-500">每一列只改一個數字重算，代價一起寫。不排序、沒有推薦，自己看哪個做得到。</p>
    <div class="mt-2">${model.actions.map(row).join('')}</div>
  </aside>`;
}

function fillFormHtml(model: TimelineModel): string {
  const o = model.overrides;
  return `<aside aria-label="補上退休目標">
    <h3 class="text-lg font-bold text-ink-800">再補三個數字，就看得到缺口</h3>
    <p class="mt-1 text-sm leading-6 text-ink-500">年資這些關鍵數字不在這裡偷算——填完會帶你去退休合併試算核對，確認後存下，時間軸就完整了。</p>
    <form data-fill-form class="mt-4 space-y-4">
      <div>
        <label for="tl-age" class="text-sm font-medium text-ink-600">目前年齡（歲）</label>
        <input id="tl-age" name="age" type="number" inputmode="numeric" min="0" max="100" step="1" required
          value="${o.currentAge !== undefined ? Math.round(o.currentAge) : ''}" placeholder="例如 45" class="${inputCls} mt-1" />
      </div>
      <div>
        <label for="tl-ret" class="text-sm font-medium text-ink-600">預計退休年齡（歲）</label>
        <input id="tl-ret" name="ret" type="number" inputmode="numeric" min="0" max="100" step="1" required
          value="${o.retireAge !== undefined ? Math.round(o.retireAge) : ''}" placeholder="例如 65" class="${inputCls} mt-1" />
      </div>
      <div>
        <label for="tl-target" class="text-sm font-medium text-ink-600">退休後每月想花多少（元）</label>
        <input id="tl-target" name="target" type="number" inputmode="numeric" min="0" step="1000" required
          value="${o.targetMonthly !== undefined ? Math.round(o.targetMonthly) : ''}" placeholder="例如 40000" class="${inputCls} mt-1" />
        <div class="mt-2 flex gap-2" role="group" aria-label="目標金額快捷">
          ${[30000, 40000, 50000].map((v) => `<button type="button" data-target-chip="${v}" class="inline-flex min-h-[44px] flex-1 items-center justify-center border border-[#C9C2AE] px-2 text-sm font-semibold text-ink-600 tabular-nums">${v.toLocaleString('zh-TW')}</button>`).join('')}
        </div>
      </div>
      <p data-fill-error class="hidden text-sm leading-6 text-[#8A3B12]" role="alert"></p>
      <button type="submit" class="${btnCls} w-full sm:w-auto">看我的缺口 →</button>
      <p class="text-xs leading-5 text-ink-400">只存在這台裝置的瀏覽器，不用註冊、不上傳。</p>
    </form>
  </aside>`;
}

function emptyHtml(): string {
  return `<div class="grid gap-10 lg:grid-cols-[minmax(0,640px)_minmax(0,360px)] lg:gap-14">
    <div>
      ${nodeList([
        {
          dot: 'dashed',
          html: `${labelHtml('還沒啟程')}
            <p class="mt-1 text-[15px] leading-7 text-ink-600">存下兩次試算，這裡會長出你的退休時間軸：現在實拿、每月可存、距退休幾年、退休後每月領多少、離目標還差多少。</p>
            <div class="mt-3 flex flex-wrap gap-3">
              <a href="${SALARY_TOOL_PATH}" class="${btnCls}">先算薪資實拿</a>
              <a href="${RETIREMENT_TOOL_PATH}" class="${ghostBtnCls}">先算退休金合併</a>
            </div>
            <p class="mt-2 text-xs leading-5 text-ink-400">算完在結果下面按「存下這次試算」就會出現在這裡。只存在這台裝置，不用註冊。</p>`,
        },
      ])}
    </div>
  </div>`;
}

function degradedHtml(kind: 'salary' | 'retirement'): string {
  const isSalary = kind === 'salary';
  return `<div class="border-t border-[#E3DCCB] py-4">
    <p class="text-[15px] font-bold text-ink-700">${isSalary ? '薪資' : '退休合併'}有存檔，但參數不足，時間軸算不出來</p>
    <p class="mt-1 text-sm leading-6 text-ink-500">這筆存檔沒有帶完整輸入，硬猜數字不老實。點回工具重算一次、按「存下這次試算」，這裡就會更新。</p>
    <a href="${isSalary ? SALARY_TOOL_PATH : RETIREMENT_TOOL_PATH}" class="${linkCls}">回${isSalary ? '薪資' : '退休合併'}試算重算 →</a>
  </div>`;
}

function exportHtml(model: TimelineModel): string {
  if (!model.salary && !model.retirement) return '';
  const canShare =
    typeof navigator !== 'undefined' &&
    typeof (navigator as any).canShare === 'function' &&
    typeof (navigator as any).share === 'function';
  return `<div class="mt-6 border-t border-[#E3DCCB] pt-5">
    <div class="flex flex-wrap gap-3">
      <button type="button" data-card-download class="${ghostBtnCls}">下載時間軸長圖</button>
      ${canShare ? `<button type="button" data-card-share class="${ghostBtnCls}">分享長圖</button>` : ''}
    </div>
    <p class="mt-2 text-xs leading-5 text-ink-400">一張安靜的長圖：紙色、細線、數字為主，假設寫在圖上。圖在這台裝置上直接產生，不上傳。</p>
    <p data-card-status class="mt-1 hidden text-sm leading-6 text-[#1D4B34]" role="status" aria-live="polite"></p>
  </div>`;
}

export function currentTimelineModel(): TimelineModel {
  const remembered = loadRemembered(
    'salary',
    {
      salary: { kind: 'number', min: 0, max: 10000000 },
      bonus: { kind: 'number', min: 0, max: 24 },
      pension: { kind: 'number', min: 0, max: 6 },
      healthDependents: { kind: 'int', min: 0, max: 3 },
      monthlyExpense: { kind: 'number', min: 0, max: 100000000 },
    },
    { legacyKey: 'taicalc_salary_inputs' },
  );
  const v = (remembered?.values ?? {}) as Record<string, unknown>;
  const asNum = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);
  return buildTimelineModel({
    records: loadSavedResults(),
    overrides: loadTimelineOverrides(),
    rememberedSalary: remembered
      ? {
          salary: asNum(v.salary),
          bonus: asNum(v.bonus),
          pension: asNum(v.pension),
          healthDependents: asNum(v.healthDependents),
          monthlyExpense: asNum(v.monthlyExpense),
        }
      : null,
  });
}

export function renderTimeline(root: HTMLElement): void {
  const model = currentTimelineModel();

  if (!model.salary && !model.retirement && !model.salaryDegraded && !model.retirementDegraded) {
    root.innerHTML = emptyHtml();
    return;
  }

  const nodes: NodeHtml[] = [];
  if (model.salary) nodes.push(...salaryNodes(model));
  else if (model.retirement) {
    const wage = Math.round(model.retirement.input.laborSavingsMonthlyWage);
    nodes.push({
      dot: 'dashed',
      html: `${labelHtml('現在・每月實拿')}
        <p class="mt-1 text-[15px] leading-7 text-ink-600">補一筆薪資試算，就能對照每月可存夠不夠。</p>
        <a href="${esc(buildShareUrl(SALARY_TOOL_PATH, [{ key: 'salary', value: wage }], { origin: '' }))}" class="${linkCls}">去算薪資實拿（已帶月薪 ${fmt(wage)}）→</a>`,
    });
  }
  if (model.retirement) nodes.push(...retirementNodes(model));

  const side = model.retirement
    ? actionsHtml(model)
    : model.retirementDegraded
      ? degradedHtml('retirement')
      : model.salary
        ? fillFormHtml(model)
        : '';

  root.innerHTML = `
    ${model.salaryDegraded && model.retirement ? degradedHtml('salary') : ''}
    ${!model.salary && !model.retirement && model.salaryDegraded ? degradedHtml('salary') : ''}
    <div class="grid gap-10 lg:grid-cols-[minmax(0,640px)_minmax(0,360px)] lg:gap-14">
      <div class="min-w-0">
        ${nodes.length ? nodeList(nodes) : ''}
        ${exportHtml(model)}
      </div>
      <div class="min-w-0 lg:border-l lg:border-[#E3DCCB] lg:pl-10">${side}</div>
    </div>`;

  bindTimelineEvents(root, model);
}

function bindTimelineEvents(root: HTMLElement, model: TimelineModel): void {
  const rerender = () => renderTimeline(root);

  root.querySelector<HTMLFormElement>('[data-expense-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector<HTMLInputElement>('#tl-expense');
    const value = Number(input?.value);
    if (!Number.isFinite(value) || value < 0) return;
    if (saveTimelineOverrides({ monthlyExpense: value, monthlySave: undefined })) rerender();
  });

  root.querySelector<HTMLFormElement>('[data-retire-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector<HTMLInputElement>('#tl-retire-age');
    const value = Math.floor(Number(input?.value));
    if (!Number.isFinite(value) || value < 0 || value > 100) return;
    if (saveTimelineOverrides({ retireAge: value })) rerender();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-target-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const input = root.querySelector<HTMLInputElement>('#tl-target');
      if (input) {
        input.value = chip.dataset.targetChip || '';
        input.focus();
      }
    });
  });

  root.querySelector<HTMLFormElement>('[data-fill-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const age = Math.floor(Number(root.querySelector<HTMLInputElement>('#tl-age')?.value));
    const ret = Math.floor(Number(root.querySelector<HTMLInputElement>('#tl-ret')?.value));
    const target = Number(root.querySelector<HTMLInputElement>('#tl-target')?.value);
    const error = root.querySelector<HTMLElement>('[data-fill-error]');
    const fail = (msg: string) => {
      if (error) {
        error.textContent = msg;
        error.classList.remove('hidden');
      }
    };
    if (!Number.isFinite(age) || age < 0 || age > 100) return fail('目前年齡填 0–100 之間的數字。');
    if (!Number.isFinite(ret) || ret < age || ret > 100) return fail('預計退休年齡要大於或等於目前年齡。');
    if (!Number.isFinite(target) || target <= 0) return fail('目標生活費填一個大於 0 的金額。');
    saveTimelineOverrides({ currentAge: age, retireAge: ret, targetMonthly: target });
    const seed = model.salary;
    window.location.href = buildShareUrl(
      RETIREMENT_TOOL_PATH,
      [
        { key: 'age', value: age },
        { key: 'ret', value: ret },
        { key: 'target', value: Math.round(target) },
        ...(seed ? [{ key: 'wage', value: Math.round(seed.salary) }, { key: 'self', value: seed.pensionRate }] : []),
      ],
      { origin: '' },
    );
  });

  root.querySelectorAll<HTMLAnchorElement>('[data-action-id]').forEach((a) => {
    a.addEventListener('click', () => track('timeline_action_click', { action_id: a.dataset.actionId || '' }));
  });

  const status = root.querySelector<HTMLElement>('[data-card-status]');
  const showStatus = (msg: string) => {
    if (!status) return;
    status.textContent = msg;
    status.classList.remove('hidden');
  };
  const makeCard = () =>
    drawTimelineCard(cardDataFromModel(model, new Date(), platformGovernance.version));

  root.querySelector<HTMLButtonElement>('[data-card-download]')?.addEventListener('click', async () => {
    try {
      const blob = await makeCard();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = timelineCardFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      track('timeline_card_download');
      showStatus('長圖已下載。');
    } catch {
      showStatus('長圖產生失敗，換個瀏覽器再試一次。');
    }
  });

  root.querySelector<HTMLButtonElement>('[data-card-share]')?.addEventListener('click', async () => {
    try {
      const blob = await makeCard();
      const file = new File([blob], timelineCardFilename(), { type: 'image/png' });
      if ((navigator as any).canShare?.({ files: [file] })) {
        await (navigator as any).share({ files: [file], title: '我的退休時間軸' });
        track('timeline_card_download');
      } else {
        showStatus('這個瀏覽器不支援分享檔案，請改用下載長圖。');
      }
    } catch {
      /* 使用者取消分享不算錯誤，不彈訊息 */
    }
  });
}

// 計算器掛載看門狗（外部檔載入，錯誤文案不進 SSR HTML，避免正常頁面被搜尋引擎收錄）。
// 計算器改 SSR（client:load）後輸入欄位由伺服端直出、首屏即存在；
// 10 秒後島區域仍無任何輸入欄位，代表整頁渲染失敗，這時才建立錯誤提示與重新載入按鈕。
(function () {
  var calculatorPanel = document.getElementById('calculator-panel');
  if (!calculatorPanel) return;
  window.setTimeout(function () {
    if (calculatorPanel.querySelector('input, select, textarea')) return;
    if (document.getElementById('calc-load-error')) return;
    var err = document.createElement('div');
    err.id = 'calc-load-error';
    err.className = 'mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-center';
    var title = document.createElement('p');
    title.className = 'text-sm font-semibold text-red-700';
    title.textContent = '計算器載入失敗';
    var desc = document.createElement('p');
    desc.className = 'mt-1 text-xs leading-5 text-red-600/80';
    desc.textContent = '可能是網路不穩或載入逾時，請重新載入頁面再試一次。';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'mt-3 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1D4B34] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#163B29]';
    btn.textContent = '重新載入';
    btn.addEventListener('click', function () {
      window.location.reload();
    });
    err.append(title, desc, btn);
    var related = calculatorPanel.querySelector('nav[aria-label="相關工具"]');
    if (related) related.before(err);
    else calculatorPanel.appendChild(err);
  }, 10000);
})();

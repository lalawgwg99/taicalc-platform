import type { APIRoute } from 'astro';
import { toolCatalog, homeToolGroups } from '../../data/toolCatalog';
import { homeSearchSynonyms } from '../../data/homeSearchSynonyms';

export const prerender = true;

// 首頁搜尋目錄改外部 JSON 懶載（2026-12-20 健檢 J04）：
// 原本 33KB 塞在首頁 data 屬性，HTML 112KB 超標；使用者聚焦搜尋框才抓。
const OVERSEAS_HREF = '/tools/overseas-card-calculator';

export const GET: APIRoute = async () => {
  const displayTools = toolCatalog.filter((tool) => tool.href !== OVERSEAS_HREF);
  const extraSearchItems = homeToolGroups.flatMap((group) =>
    (group.extraLinks ?? []).map((link) => ({
      href: link.href,
      label: link.label,
      desc: link.desc,
      category: group.title,
      tags: ['買房', '持有成本', '養房', '房屋稅', '地價稅', '管理費'],
    })),
  );
  const data = {
    tools: [...displayTools, ...extraSearchItems],
    synonyms: homeSearchSynonyms,
  };
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};

import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { homeToolGroups, toolCatalog } from '../data/toolCatalog';
import { toolLastUpdated } from '../data/toolLastUpdated';
import { taxYears } from '../data/taxYears';
import cities from '../data/cities.json';

export const prerender = true;

const SITE = 'https://taicalc.com';

// 工具頁 lastmod 單一來源：src/data/toolLastUpdated.ts（與各頁顯示的更新日共用）。

const escapeXml = (value: string) =>
  value.replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;',
  })[character] ?? character);

export const GET: APIRoute = async () => {
  const posts = await getCollection('blog');
  // 首頁與 /blog 的 lastmod 取全站最新內容日期（文章 updated/date 與工具更新日取最大值），不用 build 當天。
  const latestContentDate = [
    ...posts.map((post) => post.data.updated ?? post.data.date),
    ...Object.values(toolLastUpdated),
  ].sort().at(-1);
  const comparePages = [

  ];

  const taxYearPages = taxYears.map((taxYear) => ({
    path: `/tax-year/${taxYear.year}`,
    priority: taxYear.isLatest ? '0.9' : '0.6',
    changefreq: 'yearly',
  }));

  const costOfLivingPages = [
    { path: '/cost-of-living', priority: '0.8', changefreq: 'monthly' },
    { path: '/cost-of-living/compare', priority: '0.8', changefreq: 'monthly' },
    ...cities.map((city) => ({
      path: `/cost-of-living/${city.slug}`,
      priority: '0.7',
      changefreq: 'monthly',
    })),
  ];

  const pages = [
    { path: '/', priority: '1.0', changefreq: 'weekly', lastmod: latestContentDate },
    { path: '/glossary', priority: '0.7', changefreq: 'monthly' },
    ...comparePages.map((comparePage) => ({
      path: comparePage.path,
      priority: comparePage.priority,
      changefreq: comparePage.changefreq,
    })),
    ...taxYearPages.map((page) => ({
      path: page.path,
      priority: page.priority,
      changefreq: page.changefreq,
    })),
    ...costOfLivingPages.map((page) => ({
      path: page.path,
      priority: page.priority,
      changefreq: page.changefreq,
    })),
    { path: '/blog', priority: '0.8', changefreq: 'weekly', lastmod: latestContentDate },
    // 工具總覽與 7 個分類入口（2026-12-24 未索引減法：原本兩邊不靠，納入 sitemap 當分類入口）。
    { path: '/tools', priority: '0.9', changefreq: 'weekly', lastmod: latestContentDate },
    ...homeToolGroups.map((group) => ({
      path: `/category/${group.slug}`,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: latestContentDate,
    })),
    // 新聞存檔頁（src/pages/news/）：homeNews 快照存檔，新增存檔時同步加在此。
    { path: '/news', priority: '0.7', changefreq: 'weekly', lastmod: '2026-12-14' },
    { path: '/news/2026-central-bank-rate-hike-half-code', priority: '0.6', changefreq: 'monthly', lastmod: '2026-12-17' },
    { path: '/news/2026-electricity-price-review-freeze', priority: '0.6', changefreq: 'monthly', lastmod: '2026-12-14' },
    { path: '/news/2026-oil-electricity-price-freeze-before-lunar-new-year', priority: '0.6', changefreq: 'monthly', lastmod: '2026-12-11' },
    { path: '/news/2027-new-rules-minimum-wage-labor-insurance', priority: '0.6', changefreq: 'monthly', lastmod: '2026-12-10' },
    { path: '/tax-season', priority: '0.8', changefreq: 'monthly' },
    { path: '/annual-checklist', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-18' },
    { path: '/housing-toolbox', priority: '0.8', changefreq: 'monthly' },
    { path: '/car-toolbox', priority: '0.8', changefreq: 'monthly' },
    { path: '/parenting-toolbox', priority: '0.8', changefreq: 'monthly' },
    { path: '/care', priority: '0.8', changefreq: 'monthly' },
    { path: '/retirement-toolbox', priority: '0.8', changefreq: 'monthly' },
    { path: '/career-toolbox', priority: '0.8', changefreq: 'monthly' },
    { path: '/partnerships', priority: '0.5', changefreq: 'monthly' },
    { path: '/about', priority: '0.5', changefreq: 'monthly' },
    { path: '/track', priority: '0.5', changefreq: 'monthly' },
    { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
    { path: '/disclaimer', priority: '0.3', changefreq: 'yearly' },
    { path: '/data-sources', priority: '0.6', changefreq: 'monthly' },
    { path: '/mortgage-rates', priority: '0.8', changefreq: 'monthly' },
    { path: '/etf-fees', priority: '0.8', changefreq: 'monthly' },
    ...toolCatalog.map((tool) => ({
      path: tool.href,
      priority: tool.isCore ? '0.9' : '0.8',
      changefreq: 'monthly',
      lastmod: toolLastUpdated[tool.href],
    })),
    ...posts.filter((post) => !post.data.noindex).map((post) => ({
      path: `/blog/${post.id}`,
      priority: '0.7',
      changefreq: 'monthly',
      lastmod: post.data.updated ?? post.data.date,
    })),
  ];

  const urls = pages.map((page) => `  <url>
    <loc>${escapeXml(`${SITE}${page.path}`)}</loc>${page.lastmod ? `
    <lastmod>${escapeXml(page.lastmod)}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};

import { homeToolGroups, toolCatalog } from './toolCatalog';
import { toolLastUpdated } from './toolLastUpdated';
import { taxYears } from './taxYears';
import cities from './cities.json';

/**
 * sitemap 單一來源（2026-12-25）：sitemap.xml 與 sitemap.json 共用這份清單，
 * 新增頁面只改這裡，兩邊自動跟上，不再各維護一份而漏同步。
 * 收錄規則：glossary 只收索引頁（子頁不入）、文章排除 noindex。
 */
export interface SitemapPost {
  id: string;
  data: { title: string; date: string; updated?: string; noindex?: boolean };
}

export interface SitemapPage {
  path: string;
  type: string;
  priority: number;
  changefreq: string;
  lastmod?: string;
  name?: string;
  title?: string;
  date?: string;
  category?: string;
  isCore?: boolean;
}

export const buildSitemapPages = (posts: SitemapPost[]): SitemapPage[] => {
  // 首頁、/blog、/tools 與分類頁的 lastmod 取全站最新內容日期
  //（文章 updated/date 與工具更新日取最大值），不用 build 當天。
  const latestContentDate = [
    ...posts.map((post) => post.data.updated ?? post.data.date),
    ...Object.values(toolLastUpdated),
  ].sort().at(-1);

  return [
    { path: '/', type: 'landing', priority: 1.0, changefreq: 'weekly', lastmod: latestContentDate },
    { path: '/glossary', type: 'glossary_index', priority: 0.7, changefreq: 'monthly' },
    ...taxYears.map((taxYear) => ({
      path: `/tax-year/${taxYear.year}`,
      type: 'tax_year',
      priority: taxYear.isLatest ? 0.9 : 0.6,
      changefreq: 'yearly',
    })),
    { path: '/cost-of-living', type: 'cost_of_living', priority: 0.8, changefreq: 'monthly' },
    { path: '/cost-of-living/compare', type: 'cost_of_living', priority: 0.8, changefreq: 'monthly' },
    ...cities.map((city) => ({
      path: `/cost-of-living/${city.slug}`,
      type: 'cost_of_living',
      priority: 0.7,
      changefreq: 'monthly',
    })),
    { path: '/blog', type: 'blog_index', priority: 0.8, changefreq: 'weekly', lastmod: latestContentDate },
    // 工具總覽與分類入口（2026-12-24 未索引減法：納入 sitemap 當分類入口）。
    { path: '/tools', type: 'tool_index', priority: 0.9, changefreq: 'weekly', lastmod: latestContentDate },
    ...homeToolGroups.map((group) => ({
      path: `/category/${group.slug}`,
      type: 'category',
      name: group.title ?? group.slug,
      priority: 0.8,
      changefreq: 'monthly',
      lastmod: latestContentDate,
    })),
    // 新聞存檔頁（src/pages/news/）：homeNews 快照存檔，新增存檔時同步加在此。
    { path: '/news', type: 'news_index', priority: 0.7, changefreq: 'weekly', lastmod: '2026-12-14' },
    { path: '/news/2026-central-bank-rate-hike-half-code', type: 'news', priority: 0.6, changefreq: 'monthly', lastmod: '2026-12-17' },
    { path: '/news/2026-electricity-price-review-freeze', type: 'news', priority: 0.6, changefreq: 'monthly', lastmod: '2026-12-14' },
    { path: '/news/2026-oil-electricity-price-freeze-before-lunar-new-year', type: 'news', priority: 0.6, changefreq: 'monthly', lastmod: '2026-12-11' },
    { path: '/news/2027-new-rules-minimum-wage-labor-insurance', type: 'news', priority: 0.6, changefreq: 'monthly', lastmod: '2026-12-10' },
    { path: '/tax-season', type: 'guide', priority: 0.8, changefreq: 'monthly' },
    { path: '/annual-checklist', type: 'guide', priority: 0.8, changefreq: 'monthly', lastmod: '2026-12-18' },
    { path: '/housing-toolbox', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/car-toolbox', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/parenting-toolbox', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/care', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/retirement-toolbox', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/career-toolbox', type: 'toolbox', priority: 0.8, changefreq: 'monthly' },
    { path: '/partnerships', type: 'page', priority: 0.5, changefreq: 'monthly' },
    { path: '/about', type: 'page', priority: 0.5, changefreq: 'monthly' },
    { path: '/track', type: 'page', priority: 0.5, changefreq: 'monthly' },
    { path: '/privacy', type: 'page', priority: 0.3, changefreq: 'yearly' },
    { path: '/disclaimer', type: 'page', priority: 0.3, changefreq: 'yearly' },
    { path: '/data-sources', type: 'page', priority: 0.6, changefreq: 'monthly' },
    { path: '/mortgage-rates', type: 'guide', priority: 0.8, changefreq: 'monthly' },
    { path: '/etf-fees', type: 'guide', priority: 0.8, changefreq: 'monthly' },
    ...toolCatalog.map((tool) => ({
      path: tool.href,
      type: 'calculator',
      name: tool.label,
      category: tool.category,
      isCore: Boolean(tool.isCore),
      priority: tool.isCore ? 0.9 : 0.8,
      changefreq: 'monthly',
      lastmod: toolLastUpdated[tool.href],
    })),
    ...posts.filter((post) => !post.data.noindex).map((post) => ({
      path: `/blog/${post.id}`,
      type: 'article',
      title: post.data.title,
      date: post.data.date,
      priority: 0.7,
      changefreq: 'monthly',
      lastmod: post.data.updated ?? post.data.date,
    })),
  ];
};

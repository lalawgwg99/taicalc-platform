import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { platformGovernance } from '../data/regulatoryMetadata';
import { buildSitemapPages } from '../data/sitemapPages';

export const prerender = true;

const SITE = 'https://taicalc.com';

// 頁面清單單一來源：src/data/sitemapPages.ts（與 sitemap.xml 共用，自動同步）。

export const GET: APIRoute = async () => {
  const posts = await getCollection('blog');
  const today = new Date().toISOString().slice(0, 10);

  const data = {
    site: SITE,
    updatedAt: today,
    version: platformGovernance.version,
    llmsTxt: `${SITE}/llms.txt`,
    llmsFullTxt: `${SITE}/llms-full.txt`,
    apiCalculators: `${SITE}/api/calculators.json`,
    pages: buildSitemapPages(posts).map((page) => ({
      url: `${SITE}${page.path}`,
      type: page.type,
      ...(page.name ? { name: page.name } : {}),
      ...(page.title ? { title: page.title } : {}),
      ...(page.date ? { date: page.date } : {}),
      ...(page.category ? { category: page.category } : {}),
      ...(page.isCore !== undefined ? { isCore: page.isCore } : {}),
      priority: page.priority,
      changefreq: page.changefreq,
      ...(page.lastmod ? { lastmod: page.lastmod } : {}),
    })),
  };

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
};

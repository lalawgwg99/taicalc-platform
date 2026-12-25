import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildSitemapPages } from '../data/sitemapPages';

export const prerender = true;

const SITE = 'https://taicalc.com';

// 頁面清單單一來源：src/data/sitemapPages.ts（與 sitemap.json 共用）。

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
  const pages = buildSitemapPages(posts);

  const urls = pages.map((page) => `  <url>
    <loc>${escapeXml(`${SITE}${page.path}`)}</loc>${page.lastmod ? `
    <lastmod>${escapeXml(page.lastmod)}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority.toFixed(1)}</priority>
  </url>`).join('\n');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};

import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { toolCatalog } from '../data/toolCatalog';
import { buildLlmsTxt } from '../data/llmsTxt';

export const prerender = true;

// llms.txt 由 toolCatalog＋專欄目錄自動產生，工具增減自動跟上（取代舊 public/llms.txt 手寫版）。
export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog'))
    .filter((post) => !post.data.unlisted && !post.data.noindex)
    .map((post) => ({
      id: post.id,
      title: post.data.title,
      date: post.data.date,
      inlineCalcType: post.data.inlineCalc?.type,
    }));
  const updatedAt = new Date().toISOString().slice(0, 10);
  return new Response(buildLlmsTxt(toolCatalog, posts, updatedAt), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
};

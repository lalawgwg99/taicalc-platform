import { describe, expect, it } from 'vitest';
import { articlesForTool, clusterOf, relatedPosts, type PostLike } from './relatedContent';

const post = (id: string, category: string, date: string, body = '', extra: Partial<PostLike> = {}): PostLike => ({
  id, title: id, category, date, body, ...extra,
});

describe('relatedContent 主題群內鏈', () => {
  it('退休同義分類歸同一群', () => {
    expect(clusterOf('退休與保障')).toBe(clusterOf('退休理財'));
    expect(clusterOf('房產居家')).toBe(clusterOf('居住與房產'));
  });

  it('relatedPosts 只給同群、排除自己與隱藏文、最新優先', () => {
    const posts = [
      post('a', '退休與保障', '2026-12-18'),
      post('b', '退休理財', '2026-12-01'),
      post('c', '退休與保障', '2026-12-10'),
      post('d', '薪資與稅務', '2026-12-17'),
      post('e', '退休理財', '2026-12-15', '', { unlisted: true }),
    ];
    expect(relatedPosts(posts, 'a').map((p) => p.id)).toEqual(['c', 'b']);
  });

  it('articlesForTool 用內文連結回連、含參數連結也算', () => {
    const posts = [
      post('x', '退休與保障', '2026-12-18', '見[合併試算](/tools/retirement-combined-calculator)'),
      post('y', '薪資與稅務', '2026-12-15', '見[薪資](/tools/salary-calculator#salary-2027)'),
      post('z', '薪資與稅務', '2026-12-16', '沒有工具連結'),
    ];
    expect(articlesForTool(posts, '/tools/retirement-combined-calculator').map((p) => p.id)).toEqual(['x']);
    expect(articlesForTool(posts, '/tools/salary-calculator').map((p) => p.id)).toEqual(['y']);
  });
});

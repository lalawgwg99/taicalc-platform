/**
 * 主題群內鏈邏輯（GEO 內鏈稽核 2026-12-18）。
 * - 文章→同群文章：分類同義詞先歸群（退休與保障＝退休理財、房產居家＝居住與房產…），
 *   避免同主題被分類寫法切成兩群、互相連不到。
 * - 工具→文章：文章內文有連到該工具的，就回連最新幾篇，讓新文不變孤兒頁，
 *   退休群工具頁（勞保年金／勞退／國保／合併）也自動有專欄入口。
 */
export interface PostLike {
  id: string;
  title: string;
  category: string;
  date: string;
  body: string;
  noindex?: boolean;
  unlisted?: boolean;
}

const CLUSTER_ALIASES: Record<string, string> = {
  '退休與保障': '退休',
  '退休理財': '退休',
  '投資與退休': '退休',
  '房產居家': '居住',
  '居住與房產': '居住',
  '家庭與育兒': '家庭',
  '工作與收入': '薪資與稅務',
  '稅務與傳承': '薪資與稅務',
  '生活計算': '生活',
  '生活': '生活',
};

export const clusterOf = (category: string): string =>
  CLUSTER_ALIASES[category.trim()] ?? category.trim();

const visible = (p: PostLike) => !p.noindex && !p.unlisted;
const byDateDesc = (a: PostLike, b: PostLike) => b.date.localeCompare(a.date);

/** 同主題群最新文章（排除自己與 noindex/unlisted）。 */
export function relatedPosts(posts: PostLike[], currentId: string, limit = 3): PostLike[] {
  const current = posts.find((p) => p.id === currentId);
  if (!current) return [];
  const cluster = clusterOf(current.category);
  return posts
    .filter((p) => p.id !== currentId && visible(p) && clusterOf(p.category) === cluster)
    .sort(byDateDesc)
    .slice(0, limit);
}

/** 內文有連到該工具的文章，最新優先（工具頁「相關專欄」回連用）。 */
export function articlesForTool(posts: PostLike[], toolHref: string, limit = 6): PostLike[] {
  const needle = `](${toolHref}`;
  const needleHtml = `href="${toolHref}`;
  return posts
    .filter((p) => visible(p) && (p.body.includes(needle) || p.body.includes(needleHtml)))
    .sort(byDateDesc)
    .slice(0, limit);
}

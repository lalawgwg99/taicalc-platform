/**
 * 專欄封面圖系統骨架（2026-12-20）。
 * 封面由 scripts/generate-blog-covers.py 程式疊字產生到 public/covers/<slug>.png
 * （1200x630，分類色＋關鍵金額大數字＋標題，不用模型畫中文）。
 * 三版樣式（A 帳本大數字／B 深綠夜版／C 編輯雜誌）預覽已交付挑選；
 * 挑定後：跑產生器 --style <a|b|c>、把 SHOW_BLOG_COVERS 改 true、推送，
 * 列表縮圖與每篇 og:image 即全站生效。新文章上線前重跑產生器補封面。
 */
export const SHOW_BLOG_COVERS = false;

export const blogCoverPath = (slug: string): string => `/covers/${slug}.png`;


import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const toolsCollection = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/tools' }),
    schema: z.object({
        title: z.string(),
        description: z.string(),
        category: z.string().default('工具'),
        order: z.number().optional(),
        icon: z.string().optional(),
    }),
});

const blogCollection = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
    schema: z.object({
        title: z.string(),
        excerpt: z.string(),
        date: z.string(),
        updated: z.string().optional(),
        category: z.string(),
        tags: z.array(z.string()),
        coverImage: z.string().optional(),
        author: z.string().default('TaiCalc 編輯部'),
        noindex: z.boolean().optional(),
        // 文章內嵌迷你試算（每篇必備）：type 見 src/components/InlineCalc.astro REGISTRY
        inlineCalc: z.object({
            type: z.string(),
            defaultValue: z.number().optional(),
            // 雙輸入類型（如 etf-dividend 的每股配息）的第二個預設值
            defaultValue2: z.number().optional(),
            // 三輸入類型（如 leave-deduction 的全勤獎金）的第三個預設值
            defaultValue3: z.number().optional(),
            // etf-dividend 配息頻率（年配 1／半年配 2／季配 4／月配 12），未填維持半年配
            freq: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(12)]).optional(),
        }).optional(),
        unlisted: z.boolean().optional(),
        faqs: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
        // 可見 FAQ（不產 FAQPage schema）：FAQ 標記不擴張，只補讀者看得到的問答
        visibleFaqs: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
        figure: z.object({
            title: z.string(),
            caption: z.string(),
            items: z.array(z.object({
                label: z.string(),
                value: z.number().nonnegative(),
                display: z.string(),
            })).min(2).max(5),
            source: z.string().optional(),
        }).optional(),
    }),
});

export const collections = {
    'tools': toolsCollection,
    'blog': blogCollection,
};

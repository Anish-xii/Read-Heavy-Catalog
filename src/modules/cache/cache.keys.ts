export const CACHE_TTL = {
  itemBySlugSec: 120,
  itemListSec: 20,
  categoryVersionSec: 3600,
  lockMs: 5000,
} as const;

export const cacheKeys = {
  itemBySlug: (slug: string) => `item:slug:${slug}`,
  categoryVersion: (category: string) => `items:cat-ver:${category}`,
  itemList: (params: {
    category: string;
    version: string;
    page: number;
    limit: number;
    sort: string;
  }) =>
    `items:list:${params.category}:v${params.version}:p${params.page}:l${params.limit}:s${params.sort}`,
  lock: (key: string) => `lock:${key}`,
} as const;
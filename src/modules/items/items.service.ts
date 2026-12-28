import { AppError } from "../../shared/errors.js";
import { CACHE_TTL, cacheKeys } from "../cache/cache.keys.js";
import {
  acquireLock,
  bumpCategoryVersion,
  delKeys,
  getCategoryVersion,
  getJson,
  releaseLock,
  setJson,
} from "../cache/cache.service.js";
import { recordRefreshLog } from "../cache/refresh-log.service.js";
import type {
  CreateItemInput,
  ListItemsQuery,
  UpdateItemInput,
} from "./items.schemas.js";

export type Actor = { id: string; role: "USER" | "ADMIN" };

export type CatalogItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  priceCents: number;
  ownerId: string;
  updatedAt: string;
};

export interface ItemsRepo {
  findBySlug(slug: string): Promise<CatalogItem | null>;
  findById(id: string): Promise<CatalogItem | null>;
  list(query: ListItemsQuery): Promise<{ items: CatalogItem[]; total: number }>;
  create(ownerId: string, input: CreateItemInput): Promise<CatalogItem>;
  update(id: string, input: UpdateItemInput): Promise<CatalogItem>;
  delete(id: string): Promise<CatalogItem | null>;
}

export async function getItemBySlug(repo: ItemsRepo, slug: string): Promise<CatalogItem> {
  const start = performance.now();
  const key = cacheKeys.itemBySlug(slug);

  const cached = await getJson<CatalogItem>(key);
  if (cached) {
    await recordRefreshLog({
      itemId: cached.id,
      status: "HIT",
      latencyMs: performance.now() - start,
    });
    return cached;
  }

  const lockToken = await acquireLock(key);
  try {
    const item = await repo.findBySlug(slug);
    if (!item) throw new AppError(404, "ITEM_NOT_FOUND", "Item not found");

    await setJson(key, item, CACHE_TTL.itemBySlugSec);
    await recordRefreshLog({
      itemId: item.id,
      status: "MISS",
      latencyMs: performance.now() - start,
    });
    return item;
  } finally {
    if (lockToken) await releaseLock(key, lockToken);
  }
}

export async function listItems(repo: ItemsRepo, query: ListItemsQuery) {
  const categoryKey = query.category ?? "all";
  const version = await getCategoryVersion(categoryKey);
  const key = cacheKeys.itemList({
    category: categoryKey,
    version,
    page: query.page,
    limit: query.limit,
    sort: query.sort,
  });

  const cached = await getJson<{ items: CatalogItem[]; total: number }>(key);
  if (cached) return cached;

  const result = await repo.list(query);
  await setJson(key, result, CACHE_TTL.itemListSec);
  return result;
}

export async function createItem(repo: ItemsRepo, actor: Actor, input: CreateItemInput) {
  const created = await repo.create(actor.id, input);
  await bumpCategoryVersion("all");
  await bumpCategoryVersion(created.category);
  return created;
}

export async function updateItem(
  repo: ItemsRepo,
  actor: Actor,
  id: string,
  input: UpdateItemInput
) {
  const existing = await repo.findById(id);
  if (!existing) throw new AppError(404, "ITEM_NOT_FOUND", "Item not found");
  if (actor.role !== "ADMIN" && existing.ownerId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Not item owner");
  }

  const updated = await repo.update(id, input);
  await delKeys(cacheKeys.itemBySlug(existing.slug), cacheKeys.itemBySlug(updated.slug));
  await bumpCategoryVersion("all");
  await bumpCategoryVersion(existing.category);
  if (updated.category !== existing.category) {
    await bumpCategoryVersion(updated.category);
  }
  return updated;
}

export async function deleteItem(repo: ItemsRepo, actor: Actor, id: string) {
  const existing = await repo.findById(id);
  if (!existing) throw new AppError(404, "ITEM_NOT_FOUND", "Item not found");
  if (actor.role !== "ADMIN" && existing.ownerId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Not item owner");
  }

  const deleted = await repo.delete(id);
  if (deleted) {
    await delKeys(cacheKeys.itemBySlug(deleted.slug));
    await bumpCategoryVersion("all");
    await bumpCategoryVersion(deleted.category);
  }
}
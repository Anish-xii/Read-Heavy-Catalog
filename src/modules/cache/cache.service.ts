import { redis } from "../../config/redis.js";
import { CACHE_TTL, cacheKeys } from "./cache.keys.js";

export async function getJson<T>(key: string): Promise<T | null> {
  const raw = await redis.get(key);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function setJson<T>(
  key: string,
  value: T,
  ttlSec: number
): Promise<void> {
  await redis.set(key, JSON.stringify(value), "EX", ttlSec);
}

export async function delKeys(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  await redis.del(...keys);
}

export async function getCategoryVersion(category: string): Promise<string> {
  const key = cacheKeys.categoryVersion(category);
  const current = await redis.get(key);
  if (current) return current;
  await redis.set(key, "1", "EX", CACHE_TTL.categoryVersionSec);
  return "1";
}

export async function bumpCategoryVersion(category: string): Promise<void> {
  const key = cacheKeys.categoryVersion(category);
  await redis.incr(key);
  await redis.expire(key, CACHE_TTL.categoryVersionSec);
}

export async function acquireLock(
  targetKey: string,
  ttlMs: number = CACHE_TTL.lockMs
): Promise<string | null> {
  const token = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const ok = await redis.set(cacheKeys.lock(targetKey), token, "PX", ttlMs, "NX");
  return ok === "OK" ? token : null;
}

export async function releaseLock(targetKey: string, token: string): Promise<void> {
  const key = cacheKeys.lock(targetKey);
  const current = await redis.get(key);
  if (current === token) {
    await redis.del(key);
  }
}
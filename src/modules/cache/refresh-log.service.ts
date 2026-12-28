import { z } from "zod";
import { db } from "../../config/prisma.js";

export const refreshStatusSchema = z.enum([
  "HIT",
  "MISS",
  "REFRESHED",
  "ERROR",
]);

export type RefreshStatus = z.infer<typeof refreshStatusSchema>;

export async function recordRefreshLog(input: {
  itemId: string;
  status: RefreshStatus;
  latencyMs: number;
}): Promise<void> {
  const parsed = refreshStatusSchema.safeParse(input.status);
  if (!parsed.success) return;

  try {
    const data = {
      itemId: input.itemId,
      status: parsed.data,
      latencyMs: Math.max(0, Math.round(input.latencyMs)),
    };

    // Replace with the exact @prisma/orm-postgres mutation API from runtime.d.mts
    // e.g. db.insert("RefreshLog", data) or db.collection("RefreshLog").create(data)
    void db;
    void data;
  } catch (err) {
    console.error("[refresh-log] failed to record:", err);
  }
}
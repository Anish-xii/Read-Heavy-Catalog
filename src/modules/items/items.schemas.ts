import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createItemSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(slugRegex),
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(80),
  priceCents: z.number().int().nonnegative(),
});

export const updateItemSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    priceCents: z.number().int().nonnegative().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one field must be provided",
  });

export const listItemsQuerySchema = z.object({
  category: z.string().trim().min(1).max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["updated_desc", "price_asc", "price_desc"]).default("updated_desc"),
});

export const itemIdParamSchema = z.object({
  id: z.string().trim().min(1),
});

export const itemSlugParamSchema = z.object({
  slug: z.string().trim().min(1).regex(slugRegex),
});

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type ListItemsQuery = z.infer<typeof listItemsQuerySchema>;
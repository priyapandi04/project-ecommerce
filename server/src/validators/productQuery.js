import { z } from "zod";

export const productQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    category: z.string().trim().max(100).optional(),
    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),
    sort: z
      .enum(["featured", "price_asc", "price_desc", "rating", "newest"])
      .default("featured"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.maxPrice >= query.minPrice,
    {
      message: "maxPrice must be greater than or equal to minPrice.",
      path: ["maxPrice"],
    },
  );

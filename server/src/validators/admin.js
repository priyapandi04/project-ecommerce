import { z } from "zod";

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const imageSchema = z
  .object({
    url: z.url(),
    alt: z.string().trim().max(200).optional().default(""),
  })
  .strict();

const productFields = {
  name: z.string().trim().min(1).max(160),
  slug,
  description: z.string().trim().min(1).max(4000),
  price: z.coerce.number().finite().min(0),
  categoryId: z.string().regex(/^[a-f\d]{24}$/i),
  images: z.array(imageSchema).min(1).max(10),
  inventory: z.coerce.number().int().min(0),
  badge: z.string().trim().max(40).optional().default(""),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
};

export const createProductSchema = z.object(productFields).strict();
export const updateProductSchema = z
  .object(productFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one product field to update.",
  });
export const inventorySchema = z
  .object({ inventory: z.coerce.number().int().min(0) })
  .strict();

const categoryFields = {
  name: z.string().trim().min(1).max(80),
  slug,
  description: z.string().trim().max(300).optional().default(""),
  image: z.union([z.url(), z.literal("")]).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
};

export const createCategorySchema = z.object(categoryFields).strict();
export const updateCategorySchema = z
  .object(categoryFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one category field to update.",
  });

export const adminProductQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  includeInactive: z.enum(["true", "false"]).default("false"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminOrderQuerySchema = z.object({
  status: z
    .enum(["pending", "paid", "processing", "shipped", "delivered", "cancelled"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(["processing", "shipped", "delivered", "cancelled"]),
    trackingNumber: z.string().trim().max(80).optional(),
  })
  .strict()
  .refine((value) => value.status !== "shipped" || Boolean(value.trackingNumber), {
    message: "A tracking number is required when shipping an order.",
    path: ["trackingNumber"],
  });

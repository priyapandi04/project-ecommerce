import { z } from "zod";

const productId = z.string().regex(/^[a-f\d]{24}$/i, "A valid product ID is required.");

export const addCartItemSchema = z
  .object({
    productId,
    quantity: z.coerce.number().int().min(1).max(100).default(1),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: z.coerce.number().int().min(1).max(100),
  })
  .strict();

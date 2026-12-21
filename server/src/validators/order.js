import { z } from "zod";

const addressField = (max) => z.string().trim().min(1).max(max);

export const checkoutSchema = z
  .object({
    shippingAddress: z
      .object({
        fullName: addressField(120),
        addressLine1: addressField(160),
        addressLine2: z.string().trim().max(160).optional().default(""),
        city: addressField(100),
        region: addressField(100),
        postalCode: addressField(24),
        country: addressField(100),
      })
      .strict(),
  })
  .strict();

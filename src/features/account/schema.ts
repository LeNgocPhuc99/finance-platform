import { z } from "zod";

export const accountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(50, "Keep it under 50 characters."),
  type: z.enum(["CASH", "BANK", "CREDIT_CARD", "SAVINGS"]),
});

export type AccountFormValues = z.infer<typeof accountSchema>;

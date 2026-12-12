import { z } from "zod";

import {
  AMOUNT_FORMAT_MESSAGE,
  AMOUNT_PATTERN,
  parseAmount,
} from "@/lib/amount";

export const budgetSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "Please enter a monthly budget.")
    .regex(AMOUNT_PATTERN, AMOUNT_FORMAT_MESSAGE)
    // A budget of 0 would make the usage bar meaningless.
    .refine((value) => parseAmount(value) > 0, "Budget must be above zero."),
});

export type BudgetFormValues = z.infer<typeof budgetSchema>;

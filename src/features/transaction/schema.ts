import { z } from "zod";

import {
  CATEGORIES,
  CATEGORY_KEYS_EXPENSE,
  CATEGORY_KEYS_INCOME,
} from "@/constants/categories";
import {
  AMOUNT_FORMAT_MESSAGE,
  AMOUNT_PATTERN,
  parseAmount,
} from "@/lib/amount";

export const transactionSchema = z
  .object({
    type: z.enum(["EXPENSE", "INCOME"]),
    amount: z
      .string()
      .trim()
      .min(1, "Enter an amount.")
      .regex(AMOUNT_PATTERN, AMOUNT_FORMAT_MESSAGE)
      .refine((value) => parseAmount(value) > 0, "Amount must be above zero."),
    // `opening_balance` is not in either list: only onboarding records it.
    category: z.enum(
      [...CATEGORY_KEYS_EXPENSE, ...CATEGORY_KEYS_INCOME],
      "Select a category.",
    ),
    accountId: z.string().min(1, "Select an account."),
    description: z
      .string()
      .trim()
      .max(200, "Keep it under 200 characters.")
      .optional(),
    date: z.date("Select a date."),
  })
  .refine((values) => CATEGORIES[values.category].type === values.type, {
    path: ["category"],
    message: "Pick a category that matches the type.",
  });

export type TransactionFormValues = z.infer<typeof transactionSchema>;

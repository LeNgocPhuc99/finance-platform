import { z } from "zod";

// Digits with up to 2 decimals; "." or "," as the decimal mark. Thousands
// separators are rejected instead of guessed ("50,000" would be ambiguous).
const AMOUNT = /^\d{1,12}([.,]\d{1,2})?$/;

export const onboardingSchema = z.object({
  startingBalance: z
    .string()
    .trim()
    .min(1, "Please enter a starting balance.")
    .regex(AMOUNT, "Enter a number like 50000 or 50000.50, without separators."),
});

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

/** Converts a value that passed `onboardingSchema` to a number. */
export const parseAmount = (value: string) => Number(value.replace(",", "."));

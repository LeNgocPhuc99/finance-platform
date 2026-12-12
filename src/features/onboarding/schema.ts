import { z } from "zod";

import { AMOUNT_FORMAT_MESSAGE, AMOUNT_PATTERN } from "@/lib/amount";

export const onboardingSchema = z.object({
  startingBalance: z
    .string()
    .trim()
    .min(1, "Please enter a starting balance.")
    .regex(AMOUNT_PATTERN, AMOUNT_FORMAT_MESSAGE),
});

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

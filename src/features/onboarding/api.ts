import type { SupabaseClient } from "@supabase/supabase-js";

import type { CompleteOnboardingInput } from "@/features/onboarding/types";

/**
 * Saves the currency and starting balance in one database transaction.
 * Returns the stored currency. Throws on failure.
 */
export async function completeOnboarding(
  supabase: SupabaseClient,
  { currency, startingBalance }: CompleteOnboardingInput,
): Promise<string> {
  const { data, error } = await supabase.rpc("complete_onboarding", {
    p_currency: currency,
    p_starting_balance: startingBalance,
  });
  if (error) throw error;
  // The client has no generated database types yet, so check at runtime.
  if (typeof data !== "string") {
    throw new Error("complete_onboarding returned no currency");
  }
  return data;
}

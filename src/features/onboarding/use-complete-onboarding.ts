import { completeOnboarding } from "@/features/onboarding/api";
import type { CompleteOnboardingInput } from "@/features/onboarding/types";
import { useSupabase } from "@/providers/supabase-provider";
import { useUserStore } from "@/features/user/store";

/** Returns an action that completes onboarding and updates the user store. */
export function useCompleteOnboarding() {
  const supabase = useSupabase();
  const setCurrency = useUserStore((state) => state.setCurrency);
  const setNeedsOnboarding = useUserStore((state) => state.setNeedsOnboarding);

  return async (input: CompleteOnboardingInput) => {
    const currency = await completeOnboarding(supabase, input);
    setCurrency(currency);
    // The guard in (root)/_layout switches to the tabs.
    setNeedsOnboarding(false);
  };
}

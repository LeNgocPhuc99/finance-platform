import { useUser } from "@clerk/expo";
import { useEffect } from "react";

import { ensureDefaultAccount, upsertUserProfile } from "@/features/user/api";
import { useUserStore } from "@/features/user/store";
import { useSupabase } from "@/providers/supabase-provider";

/**
 * Mirrors the signed-in Clerk user into Supabase and makes sure they have a
 * default account. Every step is safe to repeat. Call it once, from the
 * signed-in layout.
 */
export function useUserSync() {
  const { user } = useUser();
  const supabase = useSupabase();

  const syncAttempt = useUserStore((state) => state.syncAttempt);
  const setCurrency = useUserStore((state) => state.setCurrency);
  const setNeedsOnboarding = useUserStore((state) => state.setNeedsOnboarding);
  const setSyncError = useUserStore((state) => state.setSyncError);
  const reset = useUserStore((state) => state.reset);

  // Primitives, so the sync re-runs only when something we store has changed.
  const userId = user?.id;
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  const imageUrl = user?.imageUrl;

  // Forget this user's data on sign-out or account switch.
  useEffect(() => reset, [userId, reset]);

  useEffect(() => {
    if (!userId || !email) return;
    let cancelled = false;

    const sync = async () => {
      const { currency } = await upsertUserProfile(supabase, {
        clerkId: userId,
        email,
        name,
        imageUrl,
      });
      if (cancelled) return;

      // Checked on every sync, so a failed first attempt is repaired later.
      await ensureDefaultAccount(supabase, userId);
      if (cancelled) return;

      if (currency) setCurrency(currency);
      setNeedsOnboarding(!currency);
    };

    sync().catch((error: unknown) => {
      if (cancelled) return;
      console.error("User sync failed:", error);
      setSyncError("Could not load your data. Please try again.");
    });

    return () => {
      cancelled = true;
    };
  }, [
    userId,
    email,
    name,
    imageUrl,
    syncAttempt,
    supabase,
    setCurrency,
    setNeedsOnboarding,
    setSyncError,
  ]);
}

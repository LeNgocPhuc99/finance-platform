import type { SupabaseClient } from "@supabase/supabase-js";

import type { UserProfile } from "@/features/user/types";

/** Postgres unique_violation: another run already created the row. */
const UNIQUE_VIOLATION = "23505";

/**
 * Creates the user row or refreshes the profile. `currency` is not in the
 * payload, so an existing choice is kept. Returns it (null = not onboarded).
 */
export async function upsertUserProfile(
  supabase: SupabaseClient,
  { clerkId, email, name, imageUrl }: UserProfile,
): Promise<{ currency: string | null }> {
  const { data, error } = await supabase
    .from("users")
    .upsert(
      { clerk_id: clerkId, email, name, image_url: imageUrl },
      { onConflict: "clerk_id" },
    )
    .select("currency")
    .single();
  if (error) throw error;
  return data;
}

/** Creates the default "Cash" account if the user has none. Safe to repeat. */
export async function ensureDefaultAccount(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  const { data: account, error: findError } = await supabase
    .from("accounts")
    .select("id")
    .eq("user_id", userId)
    .eq("is_default", true)
    .limit(1)
    .maybeSingle();
  if (findError) throw findError;
  if (account) return;

  const { error } = await supabase.from("accounts").insert({
    user_id: userId,
    name: "Cash",
    type: "CASH",
    balance: 0,
    is_default: true,
  });
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** Changes the display currency. Stored amounts are not converted. */
export async function updateCurrency(
  supabase: SupabaseClient,
  userId: string,
  currency: string,
): Promise<void> {
  const { data, error } = await supabase
    .from("users")
    .update({ currency })
    .eq("clerk_id", userId)
    .select("clerk_id");
  if (error) throw error;
  if (data.length === 0) throw new Error("User not found");
}

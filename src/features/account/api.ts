import type { SupabaseClient } from "@supabase/supabase-js";

import type { Account } from "@/features/account/types";

// Aliases map snake_case columns to the fields of `Account`.
const ACCOUNT_COLUMNS =
  "id, userId:user_id, name, type, balance, isDefault:is_default, createdAt:created_at";

export async function getAccounts(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("accounts")
    .select(ACCOUNT_COLUMNS)
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data as Account[];
}

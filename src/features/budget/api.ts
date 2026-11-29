import type { SupabaseClient } from "@supabase/supabase-js";

import type { Budget } from "@/features/budget/types";

// Aliases map snake_case columns to the fields of `Budget`.
const BUDGET_COLUMNS =
  "id, userId:user_id, amount, lastAlertSent:last_alert_sent, lastAlertThreshold:last_alert_threshold, createdAt:created_at, updatedAt:updated_at";

export async function getBudget(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("budgets")
    .select(BUDGET_COLUMNS)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data as Budget | null;
}

export async function upsertBudget(
  supabase: SupabaseClient,
  userId: string,
  amount: number,
) {
  const { data, error } = await supabase
    .from("budgets")
    .upsert({ user_id: userId, amount }, { onConflict: "user_id" })
    .select(BUDGET_COLUMNS)
    .single();

  if (error) throw error;
  return data as Budget;
}
